
using API.Data;
using API.DTOs.Quotations;
using API.Models;
using API.Services.Organizations;
using Microsoft.EntityFrameworkCore;

namespace API.Services.Quotations
{
    public class QuotationService : IQuotationService
    {
        private readonly ApplicationDbContext _context;
        private readonly ICurrentOrganization _currentOrganization;

        public QuotationService(
            ApplicationDbContext context,
            ICurrentOrganization currentOrganization)
        {
            _context = context;
            _currentOrganization = currentOrganization;
        }

        // =========================================================
        // OPEN MAINTENANCE REQUEST FOR BIDDING
        // =========================================================

        public async Task<bool> OpenForBiddingAsync(
            int maintenanceRequestId,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return false;

            var member = await GetCurrentMemberAsync(
                organization, cancellationToken);

            if (!IsManager(member))
                return false;

            var maintenanceRequest = await _context.MaintenanceRequests
                .Include(r => r.Unit)
                    .ThenInclude(u => u.Property)
                .Include(r => r.WorkOrder)
                .FirstOrDefaultAsync(
                    r =>
                        r.Id == maintenanceRequestId &&
                        r.Unit.Property.OrganizationId ==
                        organization.OrganizationId,
                    cancellationToken);

            if (maintenanceRequest == null ||
                maintenanceRequest.WorkOrder != null ||
                maintenanceRequest.Status != "Submitted" ||
                string.IsNullOrWhiteSpace(maintenanceRequest.Category) ||
                maintenanceRequest.Category == "Uncategorized" ||
                string.IsNullOrWhiteSpace(maintenanceRequest.Priority) ||
                maintenanceRequest.Priority == "Unassigned")
            {
                return false;
            }

            var previousStatus = maintenanceRequest.Status;
            var now = DateTime.UtcNow;

            maintenanceRequest.Status = "Open for Bidding";

            _context.MaintenanceRequestHistories.Add(
                new MaintenanceRequestHistory
                {
                    MaintenanceRequestId = maintenanceRequest.Id,
                    ChangedByMemberId = member!.Id,
                    PreviousStatus = previousStatus,
                    NewStatus = "Open for Bidding",
                    Notes = "Maintenance request published for technician quotations.",
                    ChangedAt = now
                });

            await _context.SaveChangesAsync(cancellationToken);

            return true;
        }

        // =========================================================
        // OWNER / MANAGER: GET ALL QUOTATIONS FOR A REQUEST
        // =========================================================

        public async Task<List<QuotationResponseDTO>>
            GetForMaintenanceRequestAsync(
                int maintenanceRequestId,
                CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return new List<QuotationResponseDTO>();

            var member = await GetCurrentMemberAsync(
                organization, cancellationToken);

            // Only Owners, Managers and Technicians can retrieve quotations.
            if (member == null ||
                (member.Role != "Owner" &&
                 member.Role != "Manager" &&
                 member.Role != "Technician"))
            {
                return new List<QuotationResponseDTO>();
            }

            var requestExists = await _context.MaintenanceRequests
                .AnyAsync(
                    r =>
                        r.Id == maintenanceRequestId &&
                        r.Unit.Property.OrganizationId ==
                        organization.OrganizationId,
                    cancellationToken);

            if (!requestExists)
                return new List<QuotationResponseDTO>();

            var query = BuildQuotationQuery()
                .Where(q => q.MaintenanceRequestId == maintenanceRequestId);

            // Technicians can only see their own quotation.
            if (member.Role == "Technician")
            {
                query = query.Where(
                    q => q.CreatedByMemberId == member.Id);
            }

            var quotations = await query
                .OrderBy(q => q.TotalAmount)
                .ThenBy(q => q.CreatedAt)
                .ToListAsync(cancellationToken);

            return quotations.Select(MapToDTO).ToList();
        }

        // =========================================================
        // TECHNICIAN: SUBMIT OR REVISE A QUOTATION
        // =========================================================

        public async Task<QuotationResponseDTO?> SubmitAsync(
            int maintenanceRequestId,
            SubmitQuotationDTO request,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var member = await GetCurrentMemberAsync(
                organization, cancellationToken);

            if (member == null || member.Role != "Technician")
                return null;

            var maintenanceRequest = await _context.MaintenanceRequests
                .Include(r => r.Unit)
                    .ThenInclude(u => u.Property)
                .FirstOrDefaultAsync(
                    r =>
                        r.Id == maintenanceRequestId &&
                        r.Unit.Property.OrganizationId ==
                        organization.OrganizationId,
                    cancellationToken);

            if (maintenanceRequest == null ||
                maintenanceRequest.Status != "Open for Bidding" ||
                maintenanceRequest.WorkOrder != null)
            {
                return null;
            }

            // Only technicians with the matching specialization
            // can submit quotations for this maintenance request.
            var hasMatchingSpecialization =
                await HasMatchingSpecializationAsync(
                    member.Id,
                    maintenanceRequest.Category,
                    cancellationToken);

            if (!hasMatchingSpecialization)
                return null;

            var workDescription = request.WorkDescription?.Trim();

            if (string.IsNullOrWhiteSpace(workDescription) ||
                workDescription.Length > 1000)
            {
                return null;
            }

            if (request.Items == null ||
                request.Items.Count == 0 ||
                request.Items.Count > 50)
            {
                return null;
            }

            decimal totalAmount = 0;

            foreach (var item in request.Items)
            {
                if (string.IsNullOrWhiteSpace(item.Description) ||
                    item.Description.Trim().Length > 300 ||
                    item.Quantity <= 0 ||
                    item.Quantity > 99999999.99m ||
                    item.UnitPrice < 0 ||
                    item.UnitPrice > 9999999999.99m)
                {
                    return null;
                }

                var itemTotal = Math.Round(
                    item.Quantity * item.UnitPrice, 2);

                if (itemTotal > 9999999999.99m)
                    return null;

                totalAmount += itemTotal;

                if (totalAmount > 9999999999.99m)
                    return null;
            }

            var quotation = await _context.Quotations
                .Include(q => q.Items)
                .FirstOrDefaultAsync(
                    q =>
                        q.MaintenanceRequestId == maintenanceRequestId &&
                        q.CreatedByMemberId == member.Id,
                    cancellationToken);

            var now = DateTime.UtcNow;

            if (quotation == null)
            {
                quotation = new Quotation
                {
                    MaintenanceRequestId = maintenanceRequestId,
                    CreatedByMemberId = member.Id,
                    CreatedAt = now,
                    Status = "Pending"
                };

                _context.Quotations.Add(quotation);
            }
            else
            {
                // Only pending quotations can be revised.
                if (quotation.Status != "Pending" ||
                    quotation.WorkOrderId != null)
                {
                    return null;
                }

                _context.QuotationItems.RemoveRange(quotation.Items);
                quotation.Items.Clear();

                quotation.WorkDescription = workDescription;
                quotation.TotalAmount = totalAmount;
                quotation.CreatedAt = now;
            }

            quotation.WorkDescription = workDescription;
            quotation.TotalAmount = totalAmount;

            foreach (var item in request.Items)
            {
                var itemTotal = Math.Round(
                    item.Quantity * item.UnitPrice, 2);

                quotation.Items.Add(new QuotationItem
                {
                    Description = item.Description.Trim(),
                    Quantity = item.Quantity,
                    UnitPrice = item.UnitPrice,
                    TotalPrice = itemTotal
                });
            }

            await _context.SaveChangesAsync(cancellationToken);

            return await GetQuotationResponseAsync(
                quotation.Id, cancellationToken);
        }

        // =========================================================
        // OWNER / MANAGER: SELECT A QUOTATION AND CREATE WORK ORDER
        // =========================================================

        public async Task<QuotationResponseDTO?> SelectAsync(
            int maintenanceRequestId,
            int quotationId,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var member = await GetCurrentMemberAsync(
                organization, cancellationToken);

            if (!IsManager(member))
                return null;

            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    cancellationToken);

            var maintenanceRequest = await _context.MaintenanceRequests
                .Include(r => r.Unit)
                    .ThenInclude(u => u.Property)
                .Include(r => r.WorkOrder)
                .FirstOrDefaultAsync(
                    r =>
                        r.Id == maintenanceRequestId &&
                        r.Unit.Property.OrganizationId ==
                        organization.OrganizationId,
                    cancellationToken);

            if (maintenanceRequest == null ||
                maintenanceRequest.Status != "Open for Bidding" ||
                maintenanceRequest.WorkOrder != null)
            {
                return null;
            }

            var selectedQuotation = await _context.Quotations
                .Include(q => q.Items)
                .Include(q => q.CreatedByMember)
                    .ThenInclude(m => m.User)
                .FirstOrDefaultAsync(
                    q =>
                        q.Id == quotationId &&
                        q.MaintenanceRequestId == maintenanceRequestId &&
                        q.Status == "Pending" &&
                        q.WorkOrderId == null,
                    cancellationToken);

            if (selectedQuotation == null)
                return null;

            var technician = await _context.OrganizationMembers
                .Include(m => m.User)
                .FirstOrDefaultAsync(
                    m =>
                        m.Id == selectedQuotation.CreatedByMemberId &&
                        m.OrganizationId == organization.OrganizationId &&
                        m.Role == "Technician" &&
                        m.IsActive &&
                        m.User.IsActive,
                    cancellationToken);

            if (technician == null)
                return null;

            // Revalidate specialization before creating the Work Order.
            // This ensures the selected technician still qualifies
            // for the maintenance request category.
            var hasMatchingSpecialization =
                await HasMatchingSpecializationAsync(
                    technician.Id,
                    maintenanceRequest.Category,
                    cancellationToken);

            if (!hasMatchingSpecialization)
                return null;

            var now = DateTime.UtcNow;

            // Create the Work Order for the selected Technician.
            var workOrder = new WorkOrder
            {
                MaintenanceRequestId = maintenanceRequest.Id,
                AssignedTechnicianId = technician.Id,
                Status = "Assigned",
                AssignedAt = now
            };

            _context.WorkOrders.Add(workOrder);

            // Approve the selected quotation.
            selectedQuotation.Status = "Approved";
            selectedQuotation.ApprovedByMemberId = member!.Id;
            selectedQuotation.ApprovedAt = now;
            selectedQuotation.WorkOrder = workOrder;

            // Reject all other pending quotations for this request.
            var otherQuotations = await _context.Quotations
                .Where(q =>
                    q.MaintenanceRequestId == maintenanceRequestId &&
                    q.Id != quotationId &&
                    q.Status == "Pending")
                .ToListAsync(cancellationToken);

            foreach (var quotation in otherQuotations)
            {
                quotation.Status = "Rejected";
                quotation.RejectedByMemberId = member.Id;
                quotation.RejectedAt = now;
                quotation.RejectionReason =
                    "Another Technician's quotation was selected.";
            }

            // Record the Work Order history.
            _context.WorkOrderHistories.Add(
                new WorkOrderHistory
                {
                    WorkOrder = workOrder,
                    ChangedByMemberId = member.Id,
                    PreviousStatus = "None",
                    NewStatus = "Assigned",
                    Notes = $"Quotation #{selectedQuotation.Id} selected. Work order assigned to {technician.User.FullName}.",
                    ChangedAt = now
                });

            // Update the original Maintenance Request.
            var previousStatus = maintenanceRequest.Status;
            maintenanceRequest.Status = "Assigned";

            _context.MaintenanceRequestHistories.Add(
                new MaintenanceRequestHistory
                {
                    MaintenanceRequestId = maintenanceRequest.Id,
                    ChangedByMemberId = member.Id,
                    PreviousStatus = previousStatus,
                    NewStatus = "Assigned",
                    Notes = $"Quotation #{selectedQuotation.Id} selected and Work Order created.",
                    ChangedAt = now
                });

            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            return await GetQuotationResponseAsync(
                selectedQuotation.Id, cancellationToken);
        }

        // =========================================================
        // OWNER / MANAGER: REJECT ALL QUOTATIONS
        // =========================================================

        public async Task<bool> RejectAllAsync(
            int maintenanceRequestId,
            ReviewQuotationDTO request,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return false;

            var member = await GetCurrentMemberAsync(
                organization, cancellationToken);

            if (!IsManager(member))
                return false;

            var reason = request.Reason?.Trim();

            if (string.IsNullOrWhiteSpace(reason) ||
                reason.Length > 500)
            {
                return false;
            }

            var maintenanceRequest = await _context.MaintenanceRequests
                .Include(r => r.Unit)
                    .ThenInclude(u => u.Property)
                .Include(r => r.WorkOrder)
                .FirstOrDefaultAsync(
                    r =>
                        r.Id == maintenanceRequestId &&
                        r.Unit.Property.OrganizationId ==
                        organization.OrganizationId,
                    cancellationToken);

            if (maintenanceRequest == null ||
                maintenanceRequest.Status != "Open for Bidding" ||
                maintenanceRequest.WorkOrder != null)
            {
                return false;
            }

            var quotations = await _context.Quotations
                .Where(q =>
                    q.MaintenanceRequestId == maintenanceRequestId &&
                    q.Status == "Pending")
                .ToListAsync(cancellationToken);

            if (quotations.Count == 0)
                return false;

            var now = DateTime.UtcNow;

            foreach (var quotation in quotations)
            {
                quotation.Status = "Rejected";
                quotation.RejectedByMemberId = member!.Id;
                quotation.RejectedAt = now;
                quotation.RejectionReason = reason;
            }

            // Return the request to Submitted so the Owner can
            // publish it again later if necessary.
            var previousStatus = maintenanceRequest.Status;
            maintenanceRequest.Status = "Submitted";

            _context.MaintenanceRequestHistories.Add(
                new MaintenanceRequestHistory
                {
                    MaintenanceRequestId = maintenanceRequest.Id,
                    ChangedByMemberId = member!.Id,
                    PreviousStatus = previousStatus,
                    NewStatus = "Submitted",
                    Notes = $"All quotations rejected. Reason: {reason}",
                    ChangedAt = now
                });

            await _context.SaveChangesAsync(cancellationToken);

            return true;
        }

        // =========================================================
        // TECHNICIAN SPECIALIZATION VALIDATION
        // =========================================================

        // Confirms that a technician has the specialization
        // required by the maintenance request category.
        private async Task<bool> HasMatchingSpecializationAsync(
            int organizationMemberId,
            string category,
            CancellationToken cancellationToken)
        {
            return await _context.OrganizationMemberSpecializations
                .AnyAsync(
                    s =>
                        s.OrganizationMemberId == organizationMemberId &&
                        s.Specialization == category,
                    cancellationToken);
        }

        // =========================================================
        // CURRENT ORGANIZATION MEMBER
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

        private static bool IsManager(OrganizationMember? member)
        {
            return member != null &&
                (member.Role == "Owner" || member.Role == "Manager");
        }

        // =========================================================
        // QUOTATION QUERY
        // =========================================================

        private IQueryable<Quotation> BuildQuotationQuery()
        {
            return _context.Quotations
                .Include(q => q.Items)

                .Include(q => q.CreatedByMember)
                    .ThenInclude(m => m.User)

                .Include(q => q.ApprovedByMember)
                    .ThenInclude(m => m!.User)

                .Include(q => q.RejectedByMember)
                    .ThenInclude(m => m!.User);
        }

        // =========================================================
        // GET ONE QUOTATION RESPONSE
        // =========================================================

        private async Task<QuotationResponseDTO?> GetQuotationResponseAsync(
            int quotationId,
            CancellationToken cancellationToken)
        {
            var quotation = await BuildQuotationQuery()
                .FirstOrDefaultAsync(
                    q => q.Id == quotationId,
                    cancellationToken);

            return quotation == null ? null : MapToDTO(quotation);
        }

        // =========================================================
        // MAP QUOTATION RESPONSE
        // =========================================================

        private static QuotationResponseDTO MapToDTO(
            Quotation quotation)
        {
            return new QuotationResponseDTO
            {
                Id = quotation.Id,
                MaintenanceRequestId = quotation.MaintenanceRequestId,
                WorkOrderId = quotation.WorkOrderId,
                CreatedByMemberId = quotation.CreatedByMemberId,
                TotalAmount = quotation.TotalAmount,
                WorkDescription = quotation.WorkDescription,
                Status = quotation.Status,

                CreatedByName =
                    quotation.CreatedByMember.User.FullName,

                CreatedAt = quotation.CreatedAt,

                ApprovedByName =
                    quotation.ApprovedByMember?.User.FullName,

                ApprovedAt = quotation.ApprovedAt,

                RejectedByName =
                    quotation.RejectedByMember?.User.FullName,

                RejectedAt = quotation.RejectedAt,

                RejectionReason = quotation.RejectionReason,

                Items = quotation.Items
                    .Select(item => new QuotationItemResponseDTO
                    {
                        Id = item.Id,
                        Description = item.Description,
                        Quantity = item.Quantity,
                        UnitPrice = item.UnitPrice,
                        TotalPrice = item.TotalPrice
                    })
                    .ToList()
            };
        }
    }
}
