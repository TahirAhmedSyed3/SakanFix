
using API.Services.Organizations;
using Microsoft.AspNetCore.Authorization;

namespace API.Authorization
{
    public class OrganizationRoleHandler
        : AuthorizationHandler<OrganizationRoleRequirement>
    {
        private readonly ICurrentOrganization _currentOrganization;

        public OrganizationRoleHandler(
            ICurrentOrganization currentOrganization)
        {
            _currentOrganization = currentOrganization;
        }

        protected override async Task HandleRequirementAsync(
            AuthorizationHandlerContext context,
            OrganizationRoleRequirement requirement)
        {
            // Retrieve the authenticated user's verified organization membership.
            var organization = await _currentOrganization.GetAsync();

            // Compare the actual database role with the required role.
            if (organization != null &&
                string.Equals(
                    organization.Role,
                    requirement.RequiredRole,
                    StringComparison.OrdinalIgnoreCase))
            {
                // Tell ASP.NET Core that this requirement is satisfied.
                context.Succeed(requirement);
            }
        }
    }
}
