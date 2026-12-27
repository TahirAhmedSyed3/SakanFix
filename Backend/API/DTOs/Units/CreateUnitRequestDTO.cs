using System.ComponentModel.DataAnnotations;

namespace API.DTOs.Units
{
    public class CreateUnitRequestDTO
    {
        [Required]
        public int PropertyId { get; set; }

        [Required]
        [MaxLength(50)]
        public string UnitNumber { get; set; } = string.Empty;

        [MaxLength(20)]
        public string? Floor { get; set; }

        [Required]
        [MaxLength(50)]
        public string UnitType { get; set; } = string.Empty;

        [Range(0.01, 999999.99)]
        public decimal Area { get; set; }

        [Required]
        [MaxLength(30)]
        public string Status { get; set; } = "Vacant";
    }
}
