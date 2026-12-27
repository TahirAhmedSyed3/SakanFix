using System.ComponentModel.DataAnnotations;

namespace API.DTOs.Tenants
{
    public class AddTenantToUnitRequestDTO
    {
        // Email of an already registered SakanFix user.
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        // Unit that the tenant will occupy.
        [Range(1, int.MaxValue)]
        public int UnitId { get; set; }
    }
}
