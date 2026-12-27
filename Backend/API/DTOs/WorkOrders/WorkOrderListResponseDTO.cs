namespace API.DTOs.WorkOrders
{
    // Lightweight response used by the Work Orders list page.
    public class WorkOrderListResponseDTO
    {
        public int Id { get; set; }

        public int MaintenanceRequestId { get; set; }

        public string Title { get; set; } = string.Empty;

        public string Description { get; set; } = string.Empty;

        public string Category { get; set; } = string.Empty;

        public string Priority { get; set; } = string.Empty;

        public int UnitId { get; set; }

        public string UnitNumber { get; set; } = string.Empty;

        public string PropertyName { get; set; } = string.Empty;

        public int AssignedTechnicianId { get; set; }

        public string AssignedTechnicianName { get; set; } = string.Empty;

        public string Status { get; set; } = string.Empty;

        public DateTime AssignedAt { get; set; }

        public DateTime? CompletedAt { get; set; }

        public decimal? ActualCost { get; set; }
    }
}