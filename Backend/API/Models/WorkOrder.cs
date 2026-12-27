
namespace API.Models
{
    public class WorkOrder
    {
        public int Id { get; set; }

        public int MaintenanceRequestId { get; set; }
        public MaintenanceRequest MaintenanceRequest { get; set; } = null!;

        public int AssignedTechnicianId { get; set; }
        public OrganizationMember AssignedTechnician { get; set; } = null!;

        public string Status { get; set; } = "Assigned";

        public DateTime AssignedAt { get; set; } = DateTime.UtcNow;

        public DateTime? CompletedAt { get; set; }

        public decimal? ActualCost { get; set; }

        public ICollection<WorkOrderAttachment> Attachments { get; set; }
            = new List<WorkOrderAttachment>();

        public ICollection<WorkOrderHistory> History { get; set; }
            = new List<WorkOrderHistory>();

        public Quotation? Quotation { get; set; }
    }
}
