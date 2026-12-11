
using System.Security.Claims;
using API.Data;
using Microsoft.EntityFrameworkCore;

namespace API.Services.Organizations
{
    public class CurrentOrganization : ICurrentOrganization
    {
        private readonly ApplicationDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public CurrentOrganization(
            ApplicationDbContext context,
            IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<CurrentOrganizationInfo?> GetAsync(
            CancellationToken cancellationToken = default)
        {
            var httpContext = _httpContextAccessor.HttpContext;

            if (httpContext == null)
            {
                return null;
            }

            // Get the authenticated user's ID from the JWT.
            var userIdValue = httpContext.User.FindFirstValue(
                ClaimTypes.NameIdentifier);

            // Get the selected organization ID from the request header.
            var organizationIdValue = httpContext.Request.Headers[
                "X-Organization-Id"].FirstOrDefault();

            if (!int.TryParse(userIdValue, out var userId) ||
                !int.TryParse(organizationIdValue, out var organizationId))
            {
                return null;
            }

            // Verify the user's active membership in this organization.
            var membership = await _context.OrganizationMembers
                .Where(member =>
                    member.UserId == userId &&
                    member.OrganizationId == organizationId &&
                    member.IsActive &&
                    member.Organization.IsActive &&
                    member.User.IsActive)
                .Select(member => new CurrentOrganizationInfo(
                    member.OrganizationId,
                    member.UserId,
                    member.Role))
                .SingleOrDefaultAsync(cancellationToken);

            return membership;
        }
    }
}
