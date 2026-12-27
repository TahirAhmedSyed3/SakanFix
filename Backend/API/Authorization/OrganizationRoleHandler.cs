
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
            // Get the user's currently selected organization.
            var organization = await _currentOrganization.GetAsync();

            // No valid organization membership means access is denied.
            if (organization == null)
                return;

            // Check whether the user's role matches ANY allowed role.
            bool hasRequiredRole = requirement.RequiredRoles.Any(role =>
                string.Equals(
                    organization.Role,
                    role,
                    StringComparison.OrdinalIgnoreCase));

            // Grant access if at least one role matches.
            if (hasRequiredRole)
            {
                context.Succeed(requirement);
            }
        }
    }
}
