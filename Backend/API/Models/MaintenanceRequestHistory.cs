namespace API.Models
{
    public class MaintenanceRequestHistory
    {
        public int Id { get; set; }

        public int MaintenanceRequestId { get; set; }

        public MaintenanceRequest MaintenanceRequest { get; set; } = null!;

        public int ChangedByMemberId { get; set; }
        public OrganizationMember ChangedByMember { get; set; } = null!;

        public string PreviousStatus { get; set; } = string.Empty;

        public string NewStatus { get; set; } = string.Empty;

        public string? Notes { get; set; }

        public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

    }
}
