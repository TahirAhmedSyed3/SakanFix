using System.ComponentModel.DataAnnotations;

namespace API.DTOs.MaintenanceRequests
{
    public class CreateMaintenanceRequestDTO
    {
        [Required]
        public int UnitId { get; set; }

        [Required]
        [StringLength(200, MinimumLength = 5)]
        public string Title { get; set; } = string.Empty;

        [Required]
        [StringLength(2000, MinimumLength = 10)]
        public string Description { get; set; } = string.Empty;

        // Category and priority are assigned by Owner or Manager
        // after reviewing the tenant's request.
    }
}