
using API.Data;
using API.DTOs.WorkOrders;
using API.DTOs.Quotations;
using API.Models;
using API.Services.Organizations;
using Microsoft.EntityFrameworkCore;

namespace API.Services.WorkOrders
{
    public class WorkOrderService : IWorkOrderService
    {
        private readonly ApplicationDbContext _context;
        private readonly ICurrentOrganization _currentOrganization;

        public WorkOrderService(
            ApplicationDbContext context,
            ICurrentOrganization currentOrganization)
        {
            _context = context;
            _currentOrganization = currentOrganization;
        }

        // =========================================================
        // 1. GET ALL WORK ORDERS
        // =========================================================

        // =========================================================
        // 1. GET ALL WORK ORDERS
        // =========================================================

        public async Task<List<WorkOrderListResponseDTO>> GetAllAsync(
            CancellationToken cancellationToken = default)
        {
            // Get the organization selected by the current user.
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return new List<WorkOrderListResponseDTO>();

            // Identify the current organization member and their role.
            var member = await GetCurrentMemberAsync(
                organization, cancellationToken);

            if (member == null)
                return new List<WorkOrderListResponseDTO>();

            // Start with work orders belonging to the selected organization.
            var query = _context.WorkOrders
                .AsNoTracking()
                .Where(w =>
                    w.MaintenanceRequest.Unit.Property.OrganizationId
                    == organization.OrganizationId);

            // Technicians can only see their own assigned work orders.
            if (member.Role == "Technician")
            {
                query = query.Where(w =>
                    w.AssignedTechnicianId == member.Id);
            }
            // Owners and Managers can see all work orders in their organization.
            else if (member.Role != "Owner" &&
                     member.Role != "Manager")
            {
                return new List<WorkOrderListResponseDTO>();
            }

            // Select only the fields needed by the list page.
            // EF Core translates this projection into SQL.
            // It does not load quotation items, histories or attachments.
            return await query
                .OrderByDescending(w => w.AssignedAt)
                .Select(w => new WorkOrderListResponseDTO
                {
                    Id = w.Id,
                    MaintenanceRequestId = w.MaintenanceRequestId,

                    Title = w.MaintenanceRequest.Title,
                    Description = w.MaintenanceRequest.Description,
                    Category = w.MaintenanceRequest.Category,
                    Priority = w.MaintenanceRequest.Priority,

                    UnitId = w.MaintenanceRequest.UnitId,
                    UnitNumber = w.MaintenanceRequest.Unit.UnitNumber,
                    PropertyName = w.MaintenanceRequest.Unit.Property.Name,

                    AssignedTechnicianId = w.AssignedTechnicianId,
                    AssignedTechnicianName =
                        w.AssignedTechnician.User.FullName,

                    Status = w.Status,
                    AssignedAt = w.AssignedAt,
                    CompletedAt = w.CompletedAt,
                    ActualCost = w.ActualCost
                })
                .ToListAsync(cancellationToken);
        }

        // =========================================================
        // 2. GET ONE WORK ORDER
        // =========================================================

        public async Task<WorkOrderResponseDTO?> GetByIdAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var member = await GetCurrentMemberAsync(
                organization, cancellationToken);

            if (member == null)
                return null;

            var query = BuildWorkOrderQuery()
                .Where(w =>
                    w.Id == id &&
                    w.MaintenanceRequest.Unit.Property.OrganizationId
                    == organization.OrganizationId);

            if (member.Role == "Technician")
            {
                query = query.Where(w =>
                    w.AssignedTechnicianId == member.Id);
            }
            else if (member.Role != "Owner" &&
                     member.Role != "Manager")
            {
                return null;
            }

            var workOrder = await query.FirstOrDefaultAsync(
                cancellationToken);

            return workOrder == null ? null : MapToDTO(workOrder);
        }

        // =========================================================
        // 3. CREATE WORK ORDER
        // =========================================================

        public async Task<WorkOrderResponseDTO?> CreateAsync(
            CreateWorkOrderDTO request,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var member = await GetCurrentMemberAsync(
                organization, cancellationToken);

            if (member == null ||
                (member.Role != "Owner" && member.Role != "Manager"))
                return null;

            var maintenanceRequest = await _context.MaintenanceRequests
                .Include(r => r.Unit)
                    .ThenInclude(u => u.Property)
                .Include(r => r.WorkOrder)
                .FirstOrDefaultAsync(
                    r =>
                        r.Id == request.MaintenanceRequestId &&
                        r.Unit.Property.OrganizationId
                        == organization.OrganizationId,
                    cancellationToken);

            // Direct assignment is only available for classified,
            // unassigned requests that have not entered bidding.
            if (maintenanceRequest == null ||
                maintenanceRequest.WorkOrder != null ||
                maintenanceRequest.Status != "Submitted" ||
                string.IsNullOrWhiteSpace(maintenanceRequest.Category) ||
                maintenanceRequest.Category == "Uncategorized" ||
                string.IsNullOrWhiteSpace(maintenanceRequest.Priority) ||
                maintenanceRequest.Priority == "Unassigned")
            {
                return null;
            }

            var technician = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m =>
                        m.Id == request.AssignedTechnicianId &&
                        m.OrganizationId == organization.OrganizationId &&
                        m.Role == "Technician" &&
                        m.IsActive &&
                        m.User.IsActive,
                    cancellationToken);

            if (technician == null)
                return null;

            // Ensure the technician has the required specialization.
            var hasMatchingSpecialization =
                await _context.OrganizationMemberSpecializations
                    .AnyAsync(
                        s =>
                            s.OrganizationMemberId == technician.Id &&
                            s.Specialization == maintenanceRequest.Category,
                        cancellationToken);

            if (!hasMatchingSpecialization)
                return null;

            var now = DateTime.UtcNow;

            var workOrder = new WorkOrder
            {
                MaintenanceRequestId = maintenanceRequest.Id,
                AssignedTechnicianId = technician.Id,
                Status = "Assigned",
                AssignedAt = now
            };

            var workOrderHistory = new WorkOrderHistory
            {
                WorkOrder = workOrder,
                ChangedByMemberId = member.Id,
                PreviousStatus = "None",
                NewStatus = "Assigned",
                Notes = "Work order assigned to technician.",
                ChangedAt = now
            };

            var maintenanceHistory = new MaintenanceRequestHistory
            {
                MaintenanceRequestId = maintenanceRequest.Id,
                ChangedByMemberId = member.Id,
                PreviousStatus = maintenanceRequest.Status,
                NewStatus = "Assigned",
                Notes = "Work order created and assigned to technician.",
                ChangedAt = now
            };

            maintenanceRequest.Status = "Assigned";

            _context.WorkOrders.Add(workOrder);
            _context.WorkOrderHistories.Add(workOrderHistory);
            _context.MaintenanceRequestHistories.Add(maintenanceHistory);

            await _context.SaveChangesAsync(cancellationToken);

            return await GetByIdAsync(workOrder.Id, cancellationToken);
        }

        // =========================================================
        // 4. UPDATE WORK ORDER STATUS
        // =========================================================

        public async Task<WorkOrderResponseDTO?> UpdateStatusAsync(
            int id,
            UpdateWorkOrderStatusDTO request,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var member = await GetCurrentMemberAsync(
                organization, cancellationToken);

            if (member == null)
                return null;

            var workOrder = await BuildWorkOrderQuery()
                .FirstOrDefaultAsync(
                    w =>
                        w.Id == id &&
                        w.MaintenanceRequest.Unit.Property.OrganizationId
                        == organization.OrganizationId,
                    cancellationToken);

            if (workOrder == null)
                return null;

            var newStatus = request.Status?.Trim();

            if (string.IsNullOrWhiteSpace(newStatus))
                return null;

            var previousStatus = workOrder.Status;

            // Technician status transitions.
            if (member.Role == "Technician")
            {
                if (workOrder.AssignedTechnicianId != member.Id)
                    return null;

                var validTransition =
                    (previousStatus == "Assigned" &&
                     newStatus == "Accepted") ||

                    (previousStatus == "Accepted" &&
                     newStatus == "In Progress") ||

                    (previousStatus == "In Progress" &&
                     newStatus == "Completed");

                if (!validTransition)
                    return null;

                // Work cannot start before quotation approval.
                if (previousStatus == "Accepted" &&
            newStatus == "In Progress" &&
            workOrder.Quotation != null &&
            workOrder.Quotation.Status != "Approved")
                {
                    return null;
                }
            }
            // Owner/Manager cancellation.
            else if (member.Role == "Owner" ||
                     member.Role == "Manager")
            {
                if (newStatus != "Cancelled")
                    return null;

                if (previousStatus != "Assigned" &&
                    previousStatus != "Accepted" &&
                    previousStatus != "In Progress")
                {
                    return null;
                }
            }
            else
            {
                return null;
            }

            var now = DateTime.UtcNow;

            workOrder.Status = newStatus;

            if (newStatus == "Completed")
                workOrder.CompletedAt = now;

            var workOrderHistory = new WorkOrderHistory
            {
                WorkOrderId = workOrder.Id,
                ChangedByMemberId = member.Id,
                PreviousStatus = previousStatus,
                NewStatus = newStatus,
                Notes = request.Notes?.Trim(),
                ChangedAt = now
            };

            _context.WorkOrderHistories.Add(workOrderHistory);

            // Synchronize the original Maintenance Request.
            string? maintenanceStatus = newStatus switch
            {
                "In Progress" => "In Progress",
                "Completed" => "Completed",
                "Cancelled" => "Cancelled",
                _ => null
            };

            if (maintenanceStatus != null &&
                workOrder.MaintenanceRequest.Status != maintenanceStatus)
            {
                var maintenanceHistory = new MaintenanceRequestHistory
                {
                    MaintenanceRequestId = workOrder.MaintenanceRequestId,
                    ChangedByMemberId = member.Id,
                    PreviousStatus = workOrder.MaintenanceRequest.Status,
                    NewStatus = maintenanceStatus,
                    Notes = request.Notes?.Trim()
                        ?? $"Work order status changed to {maintenanceStatus}.",
                    ChangedAt = now
                };

                workOrder.MaintenanceRequest.Status = maintenanceStatus;

                _context.MaintenanceRequestHistories.Add(
                    maintenanceHistory);
            }

            await _context.SaveChangesAsync(cancellationToken);

            return await GetByIdAsync(id, cancellationToken);
        }

        // =========================================================
        // 5. GET CURRENT ORGANIZATION MEMBER
        // =========================================================

        private async Task<OrganizationMember?> GetCurrentMemberAsync(
            CurrentOrganizationInfo organization,
            CancellationToken cancellationToken)
        {
            return await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m =>
                        m.OrganizationId == organization.OrganizationId &&
                        m.UserId == organization.UserId &&
                        m.IsActive &&
                        m.User.IsActive,
                    cancellationToken);
        }

        // =========================================================
        // 6. LOAD WORK ORDER AND RELATED INFORMATION
        // =========================================================

        private IQueryable<WorkOrder> BuildWorkOrderQuery()
        {
            return _context.WorkOrders

                .Include(w => w.MaintenanceRequest)
                    .ThenInclude(r => r.Unit)
                        .ThenInclude(u => u.Property)

                .Include(w => w.AssignedTechnician)
                    .ThenInclude(m => m.User)

                .Include(w => w.History)
                    .ThenInclude(h => h.ChangedByMember)
                        .ThenInclude(m => m.User)

                .Include(w => w.Attachments)
                    .ThenInclude(a => a.UploadedByMember)
                        .ThenInclude(m => m.User)

                // Load quotation and its cost items.
                .Include(w => w.Quotation)
                    .ThenInclude(q => q!.Items)

                // Load quotation creator.
                .Include(w => w.Quotation)
                    .ThenInclude(q => q!.CreatedByMember)
                        .ThenInclude(m => m.User)

                // Load quotation approver.
                .Include(w => w.Quotation)
                    .ThenInclude(q => q!.ApprovedByMember)
                        .ThenInclude(m => m!.User)

                // Load quotation rejecter.
                .Include(w => w.Quotation)
                    .ThenInclude(q => q!.RejectedByMember)
                        .ThenInclude(m => m!.User);
        }

        // =========================================================
        // 7. MAP WORK ORDER TO RESPONSE DTO
        // =========================================================

        private static WorkOrderResponseDTO MapToDTO(
            WorkOrder workOrder)
        {
            var maintenanceRequest = workOrder.MaintenanceRequest;

            return new WorkOrderResponseDTO
            {
                Id = workOrder.Id,
                MaintenanceRequestId = workOrder.MaintenanceRequestId,

                Title = maintenanceRequest.Title,
                Description = maintenanceRequest.Description,
                Category = maintenanceRequest.Category,
                Priority = maintenanceRequest.Priority,

                UnitId = maintenanceRequest.UnitId,
                UnitNumber = maintenanceRequest.Unit.UnitNumber,
                PropertyName = maintenanceRequest.Unit.Property.Name,

                AssignedTechnicianId = workOrder.AssignedTechnicianId,
                AssignedTechnicianName =
                    workOrder.AssignedTechnician.User.FullName,

                Status = workOrder.Status,
                AssignedAt = workOrder.AssignedAt,
                CompletedAt = workOrder.CompletedAt,
                ActualCost = workOrder.ActualCost,

                // Include quotation details when a quotation exists.
                Quotation = workOrder.Quotation == null ? null :
    new QuotationResponseDTO
    {
        Id = workOrder.Quotation.Id,
        MaintenanceRequestId = workOrder.Quotation.MaintenanceRequestId,
        WorkOrderId = workOrder.Quotation.WorkOrderId,
        CreatedByMemberId = workOrder.Quotation.CreatedByMemberId,
        TotalAmount = workOrder.Quotation.TotalAmount,
        WorkDescription = workOrder.Quotation.WorkDescription,
                        Status = workOrder.Quotation.Status,

                       

                        CreatedByName =
                            workOrder.Quotation.CreatedByMember.User.FullName,

                        CreatedAt = workOrder.Quotation.CreatedAt,

                        ApprovedByName =
                            workOrder.Quotation.ApprovedByMember?.User.FullName,

                        ApprovedAt = workOrder.Quotation.ApprovedAt,

                        RejectedByName =
                            workOrder.Quotation.RejectedByMember?.User.FullName,

                        RejectedAt = workOrder.Quotation.RejectedAt,

                        RejectionReason =
                            workOrder.Quotation.RejectionReason,

                        Items = workOrder.Quotation.Items
                            .Select(item => new QuotationItemResponseDTO
                            {
                                Id = item.Id,
                                Description = item.Description,
                                Quantity = item.Quantity,
                                UnitPrice = item.UnitPrice,
                                TotalPrice = item.TotalPrice
                            })
                            .ToList()
                    },

                History = workOrder.History
                    .OrderBy(h => h.ChangedAt)
                    .Select(h => new WorkOrderHistoryResponseDTO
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

                Attachments = workOrder.Attachments
                    .OrderBy(a => a.UploadedAt)
                    .Select(a => new WorkOrderAttachmentResponseDTO
                    {
                        Id = a.Id,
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
