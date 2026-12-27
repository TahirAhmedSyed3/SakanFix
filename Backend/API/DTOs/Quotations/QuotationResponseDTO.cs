namespace API.DTOs.Quotations
{
    public class QuotationResponseDTO
    {
        public int Id { get; set; }

        public int MaintenanceRequestId { get; set; }

        public int? WorkOrderId { get; set; }

        public int CreatedByMemberId { get; set; }

        public decimal TotalAmount { get; set; }

        public string WorkDescription { get; set; } = string.Empty;

        public string Status { get; set; } = string.Empty;

        public string CreatedByName { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; }

        public string? ApprovedByName { get; set; }

        public DateTime? ApprovedAt { get; set; }

        public string? RejectedByName { get; set; }

        public DateTime? RejectedAt { get; set; }

        public string? RejectionReason { get; set; }

        public List<QuotationItemResponseDTO> Items { get; set; }
            = new();
    }
}