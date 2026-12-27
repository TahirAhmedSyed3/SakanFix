
using API.DTOs.Quotations;

namespace API.DTOs.WorkOrders
{
    // Complete information returned when the frontend retrieves a work order.
    public class WorkOrderResponseDTO
    {
        public int Id { get; set; }

        public int MaintenanceRequestId { get; set; }

        // Original maintenance request details.
        public string Title { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public string Category { get; set; } = string.Empty;

        public string Priority { get; set; } = string.Empty;

        // Property and unit details.
        public int UnitId { get; set; }

        public string UnitNumber { get; set; } = string.Empty;

        public string PropertyName { get; set; } = string.Empty;

        // Assigned Technician details.
        public int AssignedTechnicianId { get; set; }

        public string AssignedTechnicianName { get; set; } = string.Empty;

        // Work order status and dates.
        public string Status { get; set; } = string.Empty;

        public DateTime AssignedAt { get; set; }

        public DateTime? CompletedAt { get; set; }

        public decimal? ActualCost { get; set; }

        // Quotation submitted by the assigned Technician.
        public QuotationResponseDTO? Quotation { get; set; }

        // Status-change timeline.
        public List<WorkOrderHistoryResponseDTO> History { get; set; }
            = new List<WorkOrderHistoryResponseDTO>();

        // Photos uploaded as completion evidence.
        public List<WorkOrderAttachmentResponseDTO> Attachments { get; set; }
            = new List<WorkOrderAttachmentResponseDTO>();
    }
}
