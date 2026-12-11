using API.Constants;
using API.Data;
using API.DTOs.Organizations;
using API.Models;
using Microsoft.EntityFrameworkCore;

namespace API.Services.Organizations
{
    public class OrganizationService : IOrganizationService
    {
        private readonly ApplicationDbContext _context;

        public OrganizationService(ApplicationDbContext context)
        {
            _context = context;
        }
        public async Task<CreateOrganizationResponseDTO> CreateAsync(int userId, CreateOrganizationRequestDTO request)
        {

            // Find the authenticated user
            var user = _context.Users.FirstOrDefault(u => u.Id == userId);

            // Only active users can create organizations
            if (user == null || !user.IsActive)
            {
                throw new UnauthorizedAccessException(
                    "User does not exist or is inactive.");
            }

            // Begin a database transaction
            await using var transaction = await _context.Database.BeginTransactionAsync();

            // Create the organization
            var organization = new Organization
            {
                Name = request.Name.Trim(),
                CommercialRegisterNumber =
                    request.CommercialRegisterNumber,
                Email = request.Email,
                PhoneNumber = request.PhoneNumber,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            _context.Organizations.Add(organization);

            // Save first to generate the organization ID
            await _context.SaveChangesAsync();

            // Automatically assign the creator as Owner
            var membership = new OrganizationMember
            {
                UserId = userId,
                OrganizationId = organization.Id,
                Role = OrganizationRoles.Owner,
                IsActive = true,
                JoinedAt = DateTime.UtcNow
            };
            _context.OrganizationMembers.Add(membership);


            await _context.SaveChangesAsync();

            // Commit both database operations together.
            await transaction.CommitAsync();

            // Return organization information
            return new CreateOrganizationResponseDTO
            {
                Id = organization.Id,
                Name = organization.Name,
                Role = membership.Role,
                CreatedAt = organization.CreatedAt
            };
        }

        public async Task<List<CreateOrganizationResponseDTO>> GetMyOrganizationsAsync(
      int userId)
        {
            var organizations = await _context.OrganizationMembers
                .Where(member =>
                    member.UserId == userId &&
                    member.User.IsActive &&
                    member.IsActive &&
                    member.Organization.IsActive)
                .Select(member => new CreateOrganizationResponseDTO
                {
                    Id = member.Organization.Id,
                    Name = member.Organization.Name,
                    Role = member.Role,
                    CreatedAt = member.Organization.CreatedAt
                })
                .ToListAsync();

            return organizations;
        }
    }
}
