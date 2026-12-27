
namespace API.Models
{
    public class Quotation
    {
        public int Id { get; set; }

        // Every quotation belongs to a Maintenance Request.
        public int MaintenanceRequestId { get; set; }
        public MaintenanceRequest MaintenanceRequest { get; set; } = null!;

        // WorkOrderId stays null until the Owner selects this quotation.
        public int? WorkOrderId { get; set; }
        public WorkOrder? WorkOrder { get; set; }

        // Technician who submitted the quotation.
        public int CreatedByMemberId { get; set; }
        public OrganizationMember CreatedByMember { get; set; } = null!;

        // Owner or Manager who approved the selected quotation.
        public int? ApprovedByMemberId { get; set; }
        public OrganizationMember? ApprovedByMember { get; set; }

        // Owner or Manager who rejected the quotation.
        public int? RejectedByMemberId { get; set; }
        public OrganizationMember? RejectedByMember { get; set; }

        // Total estimated repair cost.
        public decimal TotalAmount { get; set; }

        // Description of the proposed repair work.
        public string WorkDescription { get; set; } = string.Empty;

        // Pending, Approved or Rejected.
        public string Status { get; set; } = "Pending";

        public string? RejectionReason { get; set; }
        public DateTime? RejectedAt { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? ApprovedAt { get; set; }

        // Itemized labour, materials and other costs.
        public ICollection<QuotationItem> Items { get; set; }
            = new List<QuotationItem>();
    }
}
