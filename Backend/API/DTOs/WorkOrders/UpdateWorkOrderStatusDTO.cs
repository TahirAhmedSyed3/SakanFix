
namespace API.DTOs.WorkOrders
{
    // Data received when someone changes a work order's status.
    public class UpdateWorkOrderStatusDTO
    {
        public string Status { get; set; } = string.Empty;

        // Optional notes, especially useful when completing a job.
        public string? Notes { get; set; }
    }
}
