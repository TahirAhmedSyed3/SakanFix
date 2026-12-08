using System.ComponentModel.DataAnnotations;

namespace API.DTOs.Auth
{
    public class RegisterRequestDTO
    {
        [Required]
        [StringLength(100)]
        public string FullName { get; set; } = string.Empty;

        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        [Required]
        [MinLength(0)]
        public string Password { get; set; } = string.Empty;
    }
}
