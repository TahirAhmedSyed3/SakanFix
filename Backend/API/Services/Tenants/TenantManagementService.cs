using API.Constants;
using API.Data;
using API.DTOs.Tenants;
using API.Models;
using API.Services.Organizations;
using Microsoft.EntityFrameworkCore;

namespace API.Services.Tenants
{
    public class TenantManagementService : ITenantManagementService
    {
        private readonly ApplicationDbContext _context;
        private readonly ICurrentOrganization _currentOrganization;

        public TenantManagementService(
            ApplicationDbContext context,
            ICurrentOrganization currentOrganization)
        {
            _context = context;
            _currentOrganization = currentOrganization;
        }

        public async Task<TenantAssignmentResponseDTO> AddTenantToUnitAsync(
            AddTenantToUnitRequestDTO request,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
            {
                throw new InvalidOperationException(
                    "Select a valid organization first.");
            }

            if (organization.Role != OrganizationRoles.Owner &&
                organization.Role != OrganizationRoles.Manager)
            {
                throw new UnauthorizedAccessException(
                    "You are not allowed to assign tenants.");
            }

            var email = request.Email.Trim();

            var user = await _context.Users
                .SingleOrDefaultAsync(
                    user => user.NormalizedEmail == email.ToUpper(),
                    cancellationToken);

            if (user == null || !user.IsActive)
            {
                throw new KeyNotFoundException(
                    "No active registered user was found with this email.");
            }

            var unit = await _context.Units
                .Include(unit => unit.Property)
                    .ThenInclude(property => property.Organization)
                .SingleOrDefaultAsync(
                    unit => unit.Id == request.UnitId &&
                            unit.Property.OrganizationId == organization.OrganizationId &&
                            unit.Property.IsActive,
                    cancellationToken);

            if (unit == null)
            {
                throw new KeyNotFoundException(
                    "Unit not found in your organization.");
            }

            var membership = await _context.OrganizationMembers
                .SingleOrDefaultAsync(
                    member =>
                        member.UserId == user.Id &&
                        member.OrganizationId == organization.OrganizationId,
                    cancellationToken);

            if (membership == null)
            {
                membership = new OrganizationMember
                {
                    UserId = user.Id,
                    OrganizationId = organization.OrganizationId,
                    Role = OrganizationRoles.Tenant,
                    IsActive = true,
                    JoinedAt = DateTime.UtcNow
                };

                _context.OrganizationMembers.Add(membership);
            }
            else
            {
                if (membership.Role != OrganizationRoles.Tenant)
                {
                    throw new InvalidOperationException(
                        "This user already has a different role in this organization.");
                }

                membership.IsActive = true;
            }

            await _context.SaveChangesAsync(cancellationToken);

            var existingAssignment = await _context.UnitTenants
                .AnyAsync(
                    assignment =>
                        assignment.UnitId == unit.Id &&
                        assignment.OrganizationMemberId == membership.Id &&
                        assignment.IsActive,
                    cancellationToken);

            if (existingAssignment)
            {
                throw new InvalidOperationException(
                    "This tenant is already assigned to this unit.");
            }

            var assignment = new UnitTenant
            {
                UnitId = unit.Id,
                OrganizationMemberId = membership.Id,
                StartDate = DateTime.UtcNow,
                IsActive = true
            };

            _context.UnitTenants.Add(assignment);

            unit.Status = "Occupied";

            await _context.SaveChangesAsync(cancellationToken);

            return new TenantAssignmentResponseDTO
            {
                OrganizationMemberId = membership.Id,
                UserId = user.Id,
                FullName = user.FullName,
                Email = user.Email ?? string.Empty,
                OrganizationId = organization.OrganizationId,
                OrganizationName = unit.Property.Organization.Name,
                UnitId = unit.Id,
                UnitNumber = unit.UnitNumber,
                PropertyName = unit.Property.Name,
                Role = membership.Role,
                AssignedAt = assignment.StartDate
            };
        }

        // Retrieve active technicians and their specializations
        // in the currently selected organization.
        // Retrieve active technicians and their specializations
        // in the currently selected organization.
        // Retrieve active technicians and their specializations
        // in the currently selected organization.
        public async Task<List<TechnicianOptionDTO>> GetTechniciansAsync(
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
            {
                throw new InvalidOperationException(
                    "Select a valid organization first.");
            }

            if (organization.Role != OrganizationRoles.Owner &&
                organization.Role != OrganizationRoles.Manager)
            {
                throw new UnauthorizedAccessException(
                    "You are not allowed to view technicians.");
            }

            var technicians = await _context.OrganizationMembers
                .Where(member =>
                    member.OrganizationId == organization.OrganizationId &&
                    member.Role == OrganizationRoles.Technician &&
                    member.IsActive &&
                    member.User.IsActive)
                .OrderBy(member => member.User.FullName)
                .Select(member => new TechnicianOptionDTO
                {
                    OrganizationMemberId = member.Id,
                    FullName = member.User.FullName,
                    Email = member.User.Email ?? string.Empty
                })
                .ToListAsync(cancellationToken);

            var technicianIds = technicians
                .Select(technician => technician.OrganizationMemberId)
                .ToList();

            var specializations = await _context.OrganizationMemberSpecializations
                .Where(s => technicianIds.Contains(s.OrganizationMemberId))
                .Select(s => new
                {
                    s.OrganizationMemberId,
                    s.Specialization
                })
                .ToListAsync(cancellationToken);

            foreach (var technician in technicians)
            {
                technician.Specializations = specializations
                    .Where(s =>
                        s.OrganizationMemberId ==
                        technician.OrganizationMemberId)
                    .Select(s => s.Specialization)
                    .Distinct()
                    .ToList();
            }

            return technicians;
        }
    }
}