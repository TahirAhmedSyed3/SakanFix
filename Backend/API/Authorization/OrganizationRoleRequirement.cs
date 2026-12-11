using Microsoft.AspNetCore.Authorization;

namespace API.Authorization
{
    public class OrganizationRoleRequirement : IAuthorizationRequirement
    {
        public string RequiredRole { get; }

        public OrganizationRoleRequirement(string requiredRole)
        {
            RequiredRole = requiredRole;
        }
    }
}
