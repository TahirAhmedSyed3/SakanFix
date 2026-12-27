
using API.Data;
using API.DTOs.MaintenanceRequests;
using API.Models;
using API.Services.Organizations;
using Microsoft.EntityFrameworkCore;

namespace API.Services.MaintenanceRequests
{
    // Handles maintenance request creation, retrieval, and management.
    // All queries are restricted to the current organization.
    public class MaintenanceRequestService : IMaintenanceRequestService
    {
        private readonly ApplicationDbContext _context;
        private readonly ICurrentOrganization _currentOrganization;

        public MaintenanceRequestService(
            ApplicationDbContext context,
            ICurrentOrganization currentOrganization)
        {
            _context = context;
            _currentOrganization = currentOrganization;
        }

        // =========================================================
        // GET ALL MAINTENANCE REQUESTS
        // =========================================================

        public async Task<List<MaintenanceRequestResponseDTO>> GetAllAsync(
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return new List<MaintenanceRequestResponseDTO>();

            var member = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m =>
                        m.OrganizationId == organization.OrganizationId &&
                        m.UserId == organization.UserId &&
                        m.IsActive,
                    cancellationToken);

            if (member == null || !member.User.IsActive)
                return new List<MaintenanceRequestResponseDTO>();

            // Restrict requests to the selected organization.
            var query = BuildRequestQuery()
                .Where(r =>
                    r.Unit.Property.OrganizationId ==
                    organization.OrganizationId);

            // Apply role-based visibility.
            query = ApplyVisibilityFilter(query, member);

            var requests = await query
                .OrderByDescending(r => r.CreatedAt)
                .ToListAsync(cancellationToken);

            return requests.Select(MapToDTO).ToList();
        }

        // =========================================================
        // GET ONE MAINTENANCE REQUEST
        // =========================================================

        public async Task<MaintenanceRequestResponseDTO?> GetByIdAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var member = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m =>
                        m.OrganizationId == organization.OrganizationId &&
                        m.UserId == organization.UserId &&
                        m.IsActive,
                    cancellationToken);

            if (member == null || !member.User.IsActive)
                return null;

            // Apply organization and role restrictions before retrieving the ID.
            var query = BuildRequestQuery()
                .Where(r =>
                    r.Unit.Property.OrganizationId ==
                    organization.OrganizationId);

            query = ApplyVisibilityFilter(query, member);

            var request = await query.FirstOrDefaultAsync(
                r => r.Id == id,
                cancellationToken);

            return request == null ? null : MapToDTO(request);
        }

        // =========================================================
        // CREATE MAINTENANCE REQUEST
        // =========================================================

        // Tenants submit the issue description and unit.
        // Category and priority are assigned later by Owner/Manager.
        public async Task<MaintenanceRequestResponseDTO?> CreateAsync(
            CreateMaintenanceRequestDTO request,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var member = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m =>
                        m.OrganizationId == organization.OrganizationId &&
                        m.UserId == organization.UserId &&
                        m.IsActive,
                    cancellationToken);

            // Only active tenants can submit maintenance requests.
            if (member == null ||
                !member.User.IsActive ||
                member.Role != "Tenant")
            {
                return null;
            }

            // Normalize tenant-provided text.
            var title = request.Title?.Trim();
            var description = request.Description?.Trim();

            if (string.IsNullOrWhiteSpace(title) ||
                string.IsNullOrWhiteSpace(description))
            {
                return null;
            }

            var now = DateTime.UtcNow;

            // Confirm that the tenant is actively assigned to the unit
            // and that the unit belongs to an active property
            // in the current organization.
            var hasActiveAssignment = await _context.UnitTenants
                .AnyAsync(
                    assignment =>
                        assignment.UnitId == request.UnitId &&
                        assignment.OrganizationMemberId == member.Id &&
                        assignment.IsActive &&
                        assignment.StartDate <= now &&
                        (assignment.EndDate == null ||
                         assignment.EndDate >= now) &&
                        assignment.Unit.Property.OrganizationId ==
                        organization.OrganizationId &&
                        assignment.Unit.Property.IsActive,
                    cancellationToken);

            if (!hasActiveAssignment)
                return null;

            // The server controls category, priority, status,
            // reporting member, and creation timestamp.
            var maintenanceRequest = new MaintenanceRequest
            {
                UnitId = request.UnitId,
                ReportedByMemberId = member.Id,
                Title = title,
                Description = description,

                // Owner or Manager assigns these after reviewing the issue.
                Category = "Uncategorized",
                Priority = "Unassigned",

                Status = "Submitted",
                CreatedAt = now
            };

            // Record the initial request submission.
            var initialHistory = new MaintenanceRequestHistory
            {
                MaintenanceRequest = maintenanceRequest,
                ChangedByMemberId = member.Id,
                PreviousStatus = "None",
                NewStatus = "Submitted",
                Notes = "Maintenance request submitted.",
                ChangedAt = now
            };

            _context.MaintenanceRequests.Add(maintenanceRequest);
            _context.MaintenanceRequestHistories.Add(initialHistory);

            await _context.SaveChangesAsync(cancellationToken);

            // Return the saved request using normal access restrictions.
            return await GetByIdAsync(
                maintenanceRequest.Id,
                cancellationToken);
        }

        // =========================================================
        // ASSIGN MAINTENANCE CATEGORY AND PRIORITY
        // =========================================================

        // Only Owners and Managers can assign these details.
        public async Task<bool> AssignDetailsAsync(
            int id,
            AssignMaintenanceDetailsDTO request,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return false;

            var member = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m =>
                        m.OrganizationId == organization.OrganizationId &&
                        m.UserId == organization.UserId &&
                        m.IsActive &&
                        m.User.IsActive,
                    cancellationToken);

            // Only Owners and Managers have permission.
            if (member == null ||
                (member.Role != "Owner" &&
                 member.Role != "Manager"))
            {
                return false;
            }

            // Categories supported by the technician specialization system.
            var allowedCategories = new[]
            {
                "Plumbing",
                "Electrical",
                "HVAC",
                "Appliance",
                "Structural",
                "Cleaning",
                "Other"
            };

            var allowedPriorities = new[]
            {
                "Low",
                "Medium",
                "High",
                "Urgent"
            };

            // Normalize category and priority to their official casing.
            var category = allowedCategories.FirstOrDefault(
                c => c.Equals(
                    request.Category?.Trim(),
                    StringComparison.OrdinalIgnoreCase));

            var priority = allowedPriorities.FirstOrDefault(
                p => p.Equals(
                    request.Priority?.Trim(),
                    StringComparison.OrdinalIgnoreCase));

            if (category == null || priority == null)
                return false;

            // Retrieve the request only if it belongs to this organization.
            var maintenanceRequest = await _context.MaintenanceRequests
                .Include(r => r.Unit)
                    .ThenInclude(u => u.Property)
                .Include(r => r.WorkOrder)
                .FirstOrDefaultAsync(
                    r =>
                        r.Id == id &&
                        r.Unit.Property.OrganizationId ==
                        organization.OrganizationId,
                    cancellationToken);

            // Details can only be assigned before bidding or Work Order creation.
            if (maintenanceRequest == null ||
                maintenanceRequest.Status != "Submitted" ||
                maintenanceRequest.WorkOrder != null)
            {
                return false;
            }

            var previousCategory = maintenanceRequest.Category;
            var previousPriority = maintenanceRequest.Priority;

            maintenanceRequest.Category = category;
            maintenanceRequest.Priority = priority;

            // Record the assignment in the request history.
            _context.MaintenanceRequestHistories.Add(
                new MaintenanceRequestHistory
                {
                    MaintenanceRequestId = maintenanceRequest.Id,
                    ChangedByMemberId = member.Id,
                    PreviousStatus = maintenanceRequest.Status,
                    NewStatus = maintenanceRequest.Status,
                    Notes =
                        $"Category assigned: {category}. " +
                        $"Priority assigned: {priority}. " +
                        $"Previous category: {previousCategory}. " +
                        $"Previous priority: {previousPriority}.",
                    ChangedAt = DateTime.UtcNow
                });

            await _context.SaveChangesAsync(cancellationToken);

            return true;
        }

        // =========================================================
        // BUILD MAINTENANCE REQUEST QUERY
        // =========================================================

        // Loads the navigation properties required by the response DTO.
        private IQueryable<MaintenanceRequest> BuildRequestQuery()
        {
            return _context.MaintenanceRequests

                .Include(r => r.Unit)
                    .ThenInclude(u => u.Property)

                .Include(r => r.ReportedByMember)
                    .ThenInclude(m => m.User)

                .Include(r => r.History)
                    .ThenInclude(h => h.ChangedByMember)
                        .ThenInclude(m => m.User)

                // Load Work Order and assigned technician.
                .Include(r => r.WorkOrder)
                    .ThenInclude(w => w.AssignedTechnician)
                        .ThenInclude(m => m.User)

                // Load the quotation selected for this Work Order.
                .Include(r => r.WorkOrder)
                    .ThenInclude(w => w.Quotation)

                // Load maintenance photos and their uploader information.
                .Include(r => r.Attachments)
                    .ThenInclude(a => a.UploadedByMember)
                        .ThenInclude(m => m.User);
        }

        // =========================================================
        // ROLE-BASED VISIBILITY
        // =========================================================

        private IQueryable<MaintenanceRequest> ApplyVisibilityFilter(
            IQueryable<MaintenanceRequest> query,
            OrganizationMember member)
        {
            switch (member.Role)
            {
                case "Owner":
                case "Manager":

                    // Owners and Managers can review all organization requests.
                    return query;

                case "Tenant":

                    // Tenants can only see requests they submitted.
                    return query.Where(
                        r => r.ReportedByMemberId == member.Id);

                case "Technician":

                    // Technicians can see:
                    // 1. Open bidding requests matching their specialization.
                    // 2. Requests with Work Orders assigned to them.
                    return query.Where(r =>
                        (
                            r.Status == "Open for Bidding" &&
                            _context.OrganizationMemberSpecializations.Any(s =>
                                s.OrganizationMemberId == member.Id &&
                                s.Specialization == r.Category)
                        )
                        ||
                        (
                            r.WorkOrder != null &&
                            r.WorkOrder.AssignedTechnicianId == member.Id
                        ));

                default:

                    // Unknown roles have no access.
                    return query.Where(r => false);
            }
        }

        // =========================================================
        // MAP ENTITY TO RESPONSE DTO
        // =========================================================

        private static MaintenanceRequestResponseDTO MapToDTO(
            MaintenanceRequest request)
        {
            return new MaintenanceRequestResponseDTO
            {
                Id = request.Id,

                UnitId = request.UnitId,
                UnitNumber = request.Unit.UnitNumber,
                PropertyName = request.Unit.Property.Name,

                Title = request.Title,
                Description = request.Description,

                Category = request.Category,
                Priority = request.Priority,
                Status = request.Status,

                CreatedAt = request.CreatedAt,

                ReportedByName =
                    request.ReportedByMember.User.FullName,

                // Work Order assignment information.
                WorkOrderId = request.WorkOrder?.Id,

                AssignedTechnicianName =
                    request.WorkOrder?.AssignedTechnician?.User?.FullName,

                AssignedAt = request.WorkOrder?.AssignedAt,

                WorkOrderStatus = request.WorkOrder?.Status,

                // Only expose the amount of an approved quotation.
                ApprovedQuotationAmount =
                    request.WorkOrder?.Quotation?.Status == "Approved"
                        ? request.WorkOrder.Quotation.TotalAmount
                        : null,

                // Display status and assignment history chronologically.
                History = request.History
                    .OrderBy(h => h.ChangedAt)
                    .Select(h => new MaintenanceRequestHistoryDTO
                    {
                        Id = h.Id,
                        PreviousStatus = h.PreviousStatus,
                        NewStatus = h.NewStatus,
                        Notes = h.Notes,
                        ChangedAt = h.ChangedAt,
                        ChangedByName =
                            h.ChangedByMember.User.FullName
                    })
                    .ToList(),

                // Return all uploaded photos.
                Attachments = request.Attachments
                    .OrderBy(a => a.UploadedAt)
                    .Select(a => new MaintenanceAttachmentResponseDTO
                    {
                        Id = a.Id,
                        FileUrl = a.FileUrl,
                        FileType = a.FileType,
                        UploadedAt = a.UploadedAt,
                        UploadedByName =
                            a.UploadedByMember.User.FullName
                    })
                    .ToList()
            };
        }
    }
}
