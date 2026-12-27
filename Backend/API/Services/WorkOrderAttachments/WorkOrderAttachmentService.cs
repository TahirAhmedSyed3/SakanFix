
using API.Data;
using API.DTOs.WorkOrders;
using API.Models;
using API.Services.FileStorage;
using API.Services.Organizations;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;

namespace API.Services.WorkOrderAttachments
{
    public class WorkOrderAttachmentService : IWorkOrderAttachmentService
    {
        private const long MaxFileSize = 5 * 1024 * 1024;
        private const int MaxFilesPerUpload = 5;

        private readonly ApplicationDbContext _context;
        private readonly ICurrentOrganization _currentOrganization;
        private readonly IFileStorageService _fileStorage;

        public WorkOrderAttachmentService(
            ApplicationDbContext context,
            ICurrentOrganization currentOrganization,
            IFileStorageService fileStorage)
        {
            _context = context;
            _currentOrganization = currentOrganization;
            _fileStorage = fileStorage;
        }

        // Upload completion evidence photos.
        public async Task<List<WorkOrderAttachmentResponseDTO>?> UploadAsync(
            int workOrderId,
            List<IFormFile> files,
            CancellationToken cancellationToken = default)
        {
            if (files == null ||
                files.Count == 0 ||
                files.Count > MaxFilesPerUpload)
            {
                return null;
            }

            var organization =
                await _currentOrganization.GetAsync(cancellationToken);

            if (organization == null)
                return null;

            var member = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m => m.OrganizationId == organization.OrganizationId
                         && m.UserId == organization.UserId
                         && m.IsActive,
                    cancellationToken);

            if (member == null || !member.User.IsActive)
                return null;

            // Only technicians can upload completion evidence.
            if (member.Role != "Technician")
                return null;

            // Find the work order inside the current organization.
            var workOrder = await _context.WorkOrders
                .Include(w => w.MaintenanceRequest)
                    .ThenInclude(r => r.Unit)
                        .ThenInclude(u => u.Property)
                .FirstOrDefaultAsync(
                    w => w.Id == workOrderId
                         && w.MaintenanceRequest.Unit.Property.OrganizationId
                            == organization.OrganizationId
                         && w.AssignedTechnicianId == member.Id,
                    cancellationToken);

            if (workOrder == null)
                return null;

            // Evidence can be uploaded while working or after completion.
            if (workOrder.Status != "In Progress" &&
                workOrder.Status != "Completed")
            {
                return null;
            }

            // Validate every image before saving any files.
            foreach (var file in files)
            {
                if (file == null ||
                    file.Length == 0 ||
                    file.Length > MaxFileSize)
                {
                    return null;
                }

                if (!await IsValidImageAsync(file, cancellationToken))
                    return null;
            }

            var savedPaths = new List<string>();
            var attachments = new List<WorkOrderAttachment>();

            try
            {
                foreach (var file in files)
                {
                    string filePath = await _fileStorage.SaveAsync(
                        file,
                        cancellationToken);

                    savedPaths.Add(filePath);

                    attachments.Add(new WorkOrderAttachment
                    {
                        WorkOrderId = workOrderId,
                        UploadedByMemberId = member.Id,
                        FileUrl = filePath,
                        FileType = file.ContentType.ToLowerInvariant(),
                        UploadedAt = DateTime.UtcNow
                    });
                }

                _context.WorkOrderAttachments.AddRange(attachments);

                await _context.SaveChangesAsync(cancellationToken);

                return attachments.Select(a =>
                    new WorkOrderAttachmentResponseDTO
                    {
                        Id = a.Id,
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
                    await _fileStorage.DeleteAsync(
                        path,
                        cancellationToken);
                }

                throw;
            }
        }

        // Retrieve an image securely.
        public async Task<(byte[] Content, string ContentType)?> GetImageAsync(
            int workOrderId,
            int attachmentId,
            CancellationToken cancellationToken = default)
        {
            var organization =
                await _currentOrganization.GetAsync(cancellationToken);

            if (organization == null)
                return null;

            var member = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m => m.OrganizationId == organization.OrganizationId
                         && m.UserId == organization.UserId
                         && m.IsActive,
                    cancellationToken);

            if (member == null || !member.User.IsActive)
                return null;

            // Find the image and verify its organization and work order.
            var attachment = await _context.WorkOrderAttachments
                .Include(a => a.WorkOrder)
                    .ThenInclude(w => w.MaintenanceRequest)
                        .ThenInclude(r => r.Unit)
                            .ThenInclude(u => u.Property)
                .FirstOrDefaultAsync(
                    a => a.Id == attachmentId
                         && a.WorkOrderId == workOrderId
                         && a.WorkOrder.MaintenanceRequest.Unit.Property.OrganizationId
                            == organization.OrganizationId,
                    cancellationToken);

            if (attachment == null)
                return null;

            var workOrder = attachment.WorkOrder;

            // Check viewing permissions.
            bool canView = member.Role switch
            {
                "Owner" => true,
                "Manager" => true,

                "Technician" =>
                    workOrder.AssignedTechnicianId == member.Id,

                _ => false
            };

            if (!canView)
                return null;

            string contentType = attachment.FileType.ToLowerInvariant();

            if (contentType != "image/jpeg" &&
                contentType != "image/png" &&
                contentType != "image/webp")
            {
                return null;
            }

            byte[]? content = await _fileStorage.ReadAsync(
                attachment.FileUrl,
                cancellationToken);

            if (content == null)
                return null;

            return (content, contentType);
        }

        // Validate the actual image signature, not just the extension.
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
