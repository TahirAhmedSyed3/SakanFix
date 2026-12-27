using System.ComponentModel.DataAnnotations;

namespace API.DTOs.MaintenanceRequests
{
    public class AssignMaintenanceDetailsDTO
    {
        [Required]
        [StringLength(50)]
        public string Category { get; set; } = string.Empty;

        [Required]
        [StringLength(20)]
        public string Priority { get; set; } = string.Empty;
    }
}