namespace API.DTOs.MaintenanceRequests
{
    // Represents one status change in a maintenance request's timeline.
    public class MaintenanceRequestHistoryDTO
    {
        public int Id { get; set; }

        public string PreviousStatus { get; set; } = string.Empty;

        public string NewStatus { get; set; } = string.Empty;

        public string? Notes { get; set; }

        public DateTime ChangedAt { get; set; }

        // Full name of the organization member who changed the status.
        public string ChangedByName { get; set; } = string.Empty;
    }
}
