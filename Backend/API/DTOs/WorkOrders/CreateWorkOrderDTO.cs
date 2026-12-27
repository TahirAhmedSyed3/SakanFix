
namespace API.DTOs.WorkOrders
{
    // Data received when an Owner or Manager creates a work order.
    public class CreateWorkOrderDTO
    {
        // The maintenance request that needs to be handled.
        public int MaintenanceRequestId { get; set; }

        // OrganizationMember.Id of the Technician receiving the job.
        public int AssignedTechnicianId { get; set; }
    }
}
