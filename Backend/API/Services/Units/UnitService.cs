
using API.Data;
using API.DTOs.Units;
using API.Models;
using API.Services.Organizations;
using Microsoft.EntityFrameworkCore;

namespace API.Services.Units
{
    public class UnitService : IUnitService
    {
        private readonly ApplicationDbContext _context;
        private readonly ICurrentOrganization _currentOrganization;

        public UnitService(
            ApplicationDbContext context,
            ICurrentOrganization currentOrganization)
        {
            _context = context;
            _currentOrganization = currentOrganization;
        }

        // Get all units belonging to the current organization.
        public async Task<List<UnitResponseDTO>> GetAllAsync(
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return new List<UnitResponseDTO>();

            return await _context.Units
                .Where(unit =>
                    unit.Property.OrganizationId == organization.OrganizationId)
                .Select(unit => MapToDTO(unit))
                .ToListAsync(cancellationToken);
        }

        // Get one unit, provided it belongs to the current organization.
        public async Task<UnitResponseDTO?> GetByIdAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var unit = await _context.Units
                .Where(unit =>
                    unit.Id == id &&
                    unit.Property.OrganizationId == organization.OrganizationId)
                .FirstOrDefaultAsync(cancellationToken);

            if (unit == null)
                return null;

            return MapToDTO(unit);
        }

        // Create a unit under a property belonging to the current organization.
        public async Task<UnitResponseDTO?> CreateAsync(
            CreateUnitRequestDTO request,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var propertyExists = await _context.Properties
                .AnyAsync(property =>
                    property.Id == request.PropertyId &&
                    property.OrganizationId == organization.OrganizationId &&
                    property.IsActive,
                    cancellationToken);

            if (!propertyExists)
                return null;

            var unit = new Unit
            {
                PropertyId = request.PropertyId,
                UnitNumber = request.UnitNumber,
                Floor = request.Floor,
                UnitType = request.UnitType,
                Area = request.Area,
                Status = request.Status
            };

            _context.Units.Add(unit);

            await _context.SaveChangesAsync(cancellationToken);

            return MapToDTO(unit);
        }

        // Update a unit belonging to the current organization.
        public async Task<UnitResponseDTO?> UpdateAsync(
            int id,
            UpdateUnitRequestDTO request,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return null;

            var unit = await _context.Units
                .Where(unit =>
                    unit.Id == id &&
                    unit.Property.OrganizationId == organization.OrganizationId)
                .FirstOrDefaultAsync(cancellationToken);

            if (unit == null)
                return null;

            unit.UnitNumber = request.UnitNumber;
            unit.Floor = request.Floor;
            unit.UnitType = request.UnitType;
            unit.Area = request.Area;
            unit.Status = request.Status;

            await _context.SaveChangesAsync(cancellationToken);

            return MapToDTO(unit);
        }

        // Get only the units actively assigned to the current tenant.
        public async Task<List<UnitResponseDTO>> GetMyAssignedUnitsAsync(
            CancellationToken cancellationToken = default)
        {
            // Get the authenticated user's organization and user IDs.
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            // No valid organization context means no units can be returned.
            if (organization == null)
                return new List<UnitResponseDTO>();

            // Find the tenant's active membership in this organization.
            var tenantMember = await _context.OrganizationMembers
                .FirstOrDefaultAsync(member =>
                    member.OrganizationId == organization.OrganizationId &&
                    member.UserId == organization.UserId &&
                    member.Role == "Tenant" &&
                    member.IsActive,
                    cancellationToken);

            // Only tenant members can use this endpoint.
            if (tenantMember == null)
                return new List<UnitResponseDTO>();

            // Use UTC so assignment dates are checked consistently.
            var now = DateTime.UtcNow;

            // Find units assigned to this tenant with currently valid assignments.
            return await _context.UnitTenants
                .Where(assignment =>
                    assignment.OrganizationMemberId == tenantMember.Id &&
                    assignment.IsActive &&
                    assignment.StartDate <= now &&
                    (assignment.EndDate == null || assignment.EndDate >= now) &&
                    assignment.Unit.Property.OrganizationId == organization.OrganizationId &&
                    assignment.Unit.Property.IsActive)
                .Select(assignment => MapToDTO(assignment.Unit))
                .ToListAsync(cancellationToken);
        }


        // Delete a unit from the database.
        public async Task<bool> DeleteAsync(
            int id,
            CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(
                cancellationToken);

            if (organization == null)
                return false;

            var unit = await _context.Units
                .Where(unit =>
                    unit.Id == id &&
                    unit.Property.OrganizationId == organization.OrganizationId)
                .FirstOrDefaultAsync(cancellationToken);

            if (unit == null)
                return false;

            _context.Units.Remove(unit);

            await _context.SaveChangesAsync(cancellationToken);

            return true;
        }

        // Convert the database model into a response DTO.
        private static UnitResponseDTO MapToDTO(Unit unit)
        {
            return new UnitResponseDTO
            {
                Id = unit.Id,
                PropertyId = unit.PropertyId,
                UnitNumber = unit.UnitNumber,
                Floor = unit.Floor,
                UnitType = unit.UnitType,
                Area = unit.Area,
                Status = unit.Status
            };
        }
    }
}
