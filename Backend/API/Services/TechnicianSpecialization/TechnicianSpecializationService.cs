using API.Data;
using API.Models;
using API.Services.Organizations;
using API.Services.TechnicianSpecialization;
using Microsoft.EntityFrameworkCore;

namespace API.Services.TechnicianSpecializations
{
    // Manages technician specializations within the current organization.
    public class TechnicianSpecializationService
        : ITechnicianSpecializationService
    {
        private readonly ApplicationDbContext _context;
        private readonly ICurrentOrganization _currentOrganization;

        private static readonly string[] AllowedSpecializations =
        {
            "Plumbing",
            "Electrical",
            "HVAC",
            "Appliance",
            "Structural",
            "Cleaning",
            "Other"
        };

        public TechnicianSpecializationService(
            ApplicationDbContext context,
            ICurrentOrganization currentOrganization)
        {
            _context = context;
            _currentOrganization = currentOrganization;
        }

        // Only owners and managers can manage technician specializations.
        private async Task<CurrentOrganizationInfo> GetAuthorizedOrganizationAsync(
            CancellationToken cancellationToken)
        {
            var current = await _currentOrganization.GetAsync(cancellationToken);

            if (current == null ||
                (current.Role != "Owner" && current.Role != "Manager"))
            {
                throw new UnauthorizedAccessException(
                    "Only owners and managers can manage technician specializations.");
            }

            return current;
        }

        // Finds an active technician inside the current organization.
        private async Task<OrganizationMember> GetTechnicianAsync(
            int organizationMemberId,
            int organizationId,
            CancellationToken cancellationToken)
        {
            var technician = await _context.OrganizationMembers
                .Include(member => member.Specializations)
                .FirstOrDefaultAsync(
                    member =>
                        member.Id == organizationMemberId &&
                        member.OrganizationId == organizationId &&
                        member.Role == "Technician" &&
                        member.IsActive,
                    cancellationToken);

            if (technician == null)
            {
                throw new KeyNotFoundException(
                    "The requested technician was not found in this organization.");
            }

            return technician;
        }

        // Returns the technician's assigned specializations.
        public async Task<List<string>> GetAsync(
            int organizationMemberId,
            CancellationToken cancellationToken = default)
        {
            var current = await GetAuthorizedOrganizationAsync(cancellationToken);

            var technician = await GetTechnicianAsync(
                organizationMemberId,
                current.OrganizationId,
                cancellationToken);

            return technician.Specializations
                .Select(item => item.Specialization)
                .OrderBy(item => item)
                .ToList();
        }

        // Replaces the technician's specialization list.
        public async Task<List<string>> UpdateAsync(
            int organizationMemberId,
            List<string> specializations,
            CancellationToken cancellationToken = default)
        {
            var current = await GetAuthorizedOrganizationAsync(cancellationToken);

            var technician = await GetTechnicianAsync(
                organizationMemberId,
                current.OrganizationId,
                cancellationToken);

            // Normalize, validate and remove duplicates.
            var normalized = new List<string>();

            foreach (var specialization in specializations ?? new List<string>())
            {
                if (string.IsNullOrWhiteSpace(specialization))
                {
                    throw new ArgumentException(
                        "Specialization values cannot be empty.");
                }

                var canonical = AllowedSpecializations.FirstOrDefault(
                    allowed => string.Equals(
                        allowed,
                        specialization.Trim(),
                        StringComparison.OrdinalIgnoreCase));

                if (canonical == null)
                {
                    throw new ArgumentException(
                        $"Invalid specialization: {specialization}");
                }

                if (!normalized.Contains(
                    canonical,
                    StringComparer.OrdinalIgnoreCase))
                {
                    normalized.Add(canonical);
                }
            }

            // Remove the technician's previous specializations.
            _context.OrganizationMemberSpecializations.RemoveRange(
                technician.Specializations);

            // Add the newly selected specializations.
            foreach (var specialization in normalized)
            {
                technician.Specializations.Add(
                    new OrganizationMemberSpecialization
                    {
                        OrganizationMemberId = technician.Id,
                        Specialization = specialization
                    });
            }

            await _context.SaveChangesAsync(cancellationToken);

            return normalized;
        }
    }
}