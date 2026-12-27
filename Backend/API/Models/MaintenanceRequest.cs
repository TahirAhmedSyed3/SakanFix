
namespace API.Models
{
    public class MaintenanceRequest
    {
        public int Id { get; set; }

        public int UnitId { get; set; }
        public Unit Unit { get; set; } = null!;

        public int ReportedByMemberId { get; set; }
        public OrganizationMember ReportedByMember { get; set; } = null!;

        public string Title { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public string Category { get; set; } = string.Empty;

        public string Priority { get; set; } = "Medium";

        // Submitted, Open for Bidding, Assigned, In Progress, Completed, Cancelled.
        public string Status { get; set; } = "Submitted";

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public ICollection<MaintenanceAttachment> Attachments { get; set; }
            = new List<MaintenanceAttachment>();

        public ICollection<MaintenanceRequestHistory> History { get; set; }
            = new List<MaintenanceRequestHistory>();

        // A request can receive quotations from multiple technicians.
        public ICollection<Quotation> Quotations { get; set; }
            = new List<Quotation>();

        // A request can generate at most one Work Order.
        public WorkOrder? WorkOrder { get; set; }
    }
}
