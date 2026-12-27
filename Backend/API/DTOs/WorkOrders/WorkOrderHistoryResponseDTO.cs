
namespace API.DTOs.WorkOrders
{
    // Represents one event in the work order timeline.
    public class WorkOrderHistoryResponseDTO
    {
        public int Id { get; set; }

        public string PreviousStatus { get; set; } = string.Empty;

        public string NewStatus { get; set; } = string.Empty;

        public string? Notes { get; set; }

        public DateTime ChangedAt { get; set; }

        public string ChangedByName { get; set; } = string.Empty;
    }
}
