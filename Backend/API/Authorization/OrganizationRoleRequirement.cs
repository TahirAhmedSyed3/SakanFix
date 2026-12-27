
using Microsoft.AspNetCore.Authorization;

namespace API.Authorization
{
    public class OrganizationRoleRequirement : IAuthorizationRequirement
    {
        public IReadOnlyCollection<string> RequiredRoles { get; }

        public OrganizationRoleRequirement(params string[] requiredRoles)
        {
            RequiredRoles = requiredRoles;
        }
    }
}
