
using API.Data;
using API.DTOs.MaintenanceRequests;
using API.Models;
using API.Services.FileStorage;
using API.Services.Organizations;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace API.Services.MaintenanceAttachments
{
    public class MaintenanceAttachmentService : IMaintenanceAttachmentService
    {
        private const long MaxFileSize = 5 * 1024 * 1024;
        private const int MaxFilesPerUpload = 5;

        private readonly ApplicationDbContext _context;
        private readonly ICurrentOrganization _currentOrganization;
        private readonly IFileStorageService _fileStorage;

        public MaintenanceAttachmentService(
            ApplicationDbContext context,
            ICurrentOrganization currentOrganization,
            IFileStorageService fileStorage)
        {
            _context = context;
            _currentOrganization = currentOrganization;
            _fileStorage = fileStorage;
        }

        // =========================================================
        // UPLOAD ATTACHMENTS
        // =========================================================

        public async Task<List<MaintenanceAttachmentResponseDTO>?> UploadAsync(
            int requestId,
            List<IFormFile> files,
            CancellationToken cancellationToken = default)
        {
            // Reject empty uploads and excessively large batches.
            if (files == null || files.Count == 0 || files.Count > MaxFilesPerUpload)
                return null;

            var organization = await _currentOrganization.GetAsync(cancellationToken);

            if (organization == null)
                return null;

            // Find the current active organization membership.
            var member = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m => m.OrganizationId == organization.OrganizationId
                         && m.UserId == organization.UserId
                         && m.IsActive,
                    cancellationToken);

            if (member == null || !member.User.IsActive)
                return null;

            // Find the request within the current organization.
            var requestQuery = _context.MaintenanceRequests
                .Include(r => r.Unit)
                    .ThenInclude(u => u.Property)
                .Where(r => r.Id == requestId
                    && r.Unit.Property.OrganizationId == organization.OrganizationId);

            // Apply role-based access.
            switch (member.Role)
            {
                case "Owner":
                case "Manager":
                    break;

                case "Tenant":
                    requestQuery = requestQuery.Where(
                        r => r.ReportedByMemberId == member.Id);
                    break;

                case "Technician":
                    requestQuery = requestQuery.Where(
                        r => r.WorkOrder != null &&
                             r.WorkOrder.AssignedTechnicianId == member.Id);
                    break;

                default:
                    return null;
            }

            var maintenanceRequest = await requestQuery
                .FirstOrDefaultAsync(cancellationToken);

            if (maintenanceRequest == null)
                return null;

            // Validate every image before saving any of them.
            foreach (var file in files)
            {
                if (file == null || file.Length == 0 || file.Length > MaxFileSize)
                    return null;

                if (!await IsValidImageAsync(file, cancellationToken))
                    return null;
            }

            var savedPaths = new List<string>();
            var attachments = new List<MaintenanceAttachment>();

            try
            {
                foreach (var file in files)
                {
                    // Save image bytes outside SQL Server.
                    string filePath = await _fileStorage.SaveAsync(
                        file, cancellationToken);

                    savedPaths.Add(filePath);

                    // Store image metadata in SQL Server.
                    attachments.Add(new MaintenanceAttachment
                    {
                        MaintenanceRequestId = requestId,
                        UploadedByMemberId = member.Id,
                        FileUrl = filePath,
                        FileType = file.ContentType.ToLowerInvariant(),
                        UploadedAt = DateTime.UtcNow
                    });
                }

                _context.MaintenanceAttachments.AddRange(attachments);
                await _context.SaveChangesAsync(cancellationToken);

                return attachments.Select(a => new MaintenanceAttachmentResponseDTO
                {
                    Id = a.Id,
                    FileUrl = a.FileUrl,
                    FileType = a.FileType,
                    UploadedAt = a.UploadedAt,
                    UploadedByName = member.User.FullName
                }).ToList();
            }
            catch
            {
                // Remove saved files if the database operation fails.
                foreach (var path in savedPaths)
                {
                    await _fileStorage.DeleteAsync(path, cancellationToken);
                }

                throw;
            }
        }

        // =========================================================
        // RETRIEVE ATTACHMENT IMAGE
        // =========================================================

        public async Task<(byte[] Content, string ContentType)?> GetImageAsync(
            int requestId,
            int attachmentId,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(cancellationToken);

            if (organization == null)
                return null;

            // Find the current active organization member.
            var member = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m => m.OrganizationId == organization.OrganizationId
                         && m.UserId == organization.UserId
                         && m.IsActive,
                    cancellationToken);

            if (member == null || !member.User.IsActive)
                return null;

            // Find the attachment and verify it belongs to this request
            // and the current organization.
            var attachment = await _context.MaintenanceAttachments
                .Include(a => a.MaintenanceRequest)
                    .ThenInclude(r => r.Unit)
                        .ThenInclude(u => u.Property)
                .Include(a => a.MaintenanceRequest)
                    .ThenInclude(r => r.WorkOrder)
                .FirstOrDefaultAsync(
                    a => a.Id == attachmentId
                         && a.MaintenanceRequestId == requestId
                         && a.MaintenanceRequest.Unit.Property.OrganizationId
                            == organization.OrganizationId,
                    cancellationToken);

            if (attachment == null)
                return null;

            var request = attachment.MaintenanceRequest;

            // Check whether the current role can view this request.
            bool canView = member.Role switch
            {
                "Owner" => true,
                "Manager" => true,

                // Tenants can view only their own requests.
                "Tenant" => request.ReportedByMemberId == member.Id,

                // Technicians can view only requests assigned to them.
                "Technician" =>
                    request.WorkOrder != null &&
                    request.WorkOrder.AssignedTechnicianId == member.Id,

                _ => false
            };

            if (!canView)
                return null;

            // Only allow supported image types.
            string contentType = attachment.FileType.ToLowerInvariant();

            if (contentType != "image/jpeg" &&
                contentType != "image/png" &&
                contentType != "image/webp")
            {
                return null;
            }

            // Read the actual image bytes from private local storage.
            byte[]? content = await _fileStorage.ReadAsync(
                attachment.FileUrl,
                cancellationToken);

            if (content == null)
                return null;

            return (content, contentType);
        }

        // =========================================================
        // IMAGE VALIDATION
        // =========================================================

        private static async Task<bool> IsValidImageAsync(
            IFormFile file,
            CancellationToken cancellationToken)
        {
            string contentType = file.ContentType.ToLowerInvariant();

            if (contentType != "image/jpeg" &&
                contentType != "image/png" &&
                contentType != "image/webp")
            {
                return false;
            }

            // Read the first 12 bytes to verify the image signature.
            byte[] header = new byte[12];

            await using var stream = file.OpenReadStream();

            int bytesRead = await stream.ReadAsync(
                header.AsMemory(0, header.Length),
                cancellationToken);

            if (contentType == "image/jpeg")
            {
                return bytesRead >= 3 &&
                       header[0] == 0xFF &&
                       header[1] == 0xD8 &&
                       header[2] == 0xFF;
            }

            if (contentType == "image/png")
            {
                return bytesRead >= 8 &&
                       header[0] == 0x89 &&
                       header[1] == 0x50 &&
                       header[2] == 0x4E &&
                       header[3] == 0x47 &&
                       header[4] == 0x0D &&
                       header[5] == 0x0A &&
                       header[6] == 0x1A &&
                       header[7] == 0x0A;
            }

            if (contentType == "image/webp")
            {
                return bytesRead >= 12 &&
                       header[0] == (byte)'R' &&
                       header[1] == (byte)'I' &&
                       header[2] == (byte)'F' &&
                       header[3] == (byte)'F' &&
                       header[8] == (byte)'W' &&
                       header[9] == (byte)'E' &&
                       header[10] == (byte)'B' &&
                       header[11] == (byte)'P';
            }

            return false;
        }
    }
}
