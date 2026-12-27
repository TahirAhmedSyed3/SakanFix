
namespace API.DTOs.MaintenanceRequests
{
    // Defines the information returned when a maintenance request is retrieved.
    public class MaintenanceRequestResponseDTO
    {
        public int Id { get; set; }

        public int UnitId { get; set; }

        public string UnitNumber { get; set; } = string.Empty;

        public string PropertyName { get; set; } = string.Empty;

        public string Title { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public string Category { get; set; } = string.Empty;

        public string Priority { get; set; } = string.Empty;

        public string Status { get; set; } = string.Empty;

        public DateTime CreatedAt { get; set; }

        public string ReportedByName { get; set; } = string.Empty;

        // Work Order assignment information.
        // These fields remain null until a quotation is selected.
        public int? WorkOrderId { get; set; }

        public string? AssignedTechnicianName { get; set; }

        public DateTime? AssignedAt { get; set; }

        public string? WorkOrderStatus { get; set; }

        public decimal? ApprovedQuotationAmount { get; set; }

        public List<MaintenanceRequestHistoryDTO> History { get; set; }
            = new List<MaintenanceRequestHistoryDTO>();

        public List<MaintenanceAttachmentResponseDTO> Attachments { get; set; }
            = new List<MaintenanceAttachmentResponseDTO>();

       
    }
}
