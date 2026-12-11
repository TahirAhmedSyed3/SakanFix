
using System.ComponentModel.DataAnnotations;

namespace API.DTOs.Organizations
{
    public class CreateOrganizationRequestDTO
    {
        [Required]
        [StringLength(200, MinimumLength = 2)]
        public string Name { get; set; } = string.Empty;

        [StringLength(50)]
        public string? CommercialRegisterNumber { get; set; }

        [EmailAddress]
        public string? Email { get; set; }

        [Phone]
        public string? PhoneNumber { get; set; }
    }
}
