using API.DTOs.WorkOrders;

namespace API.Services.WorkOrders
{
    // Defines the operations available for Work Orders.
    public interface IWorkOrderService
    {
        // Retrieve lightweight work order summaries.
        Task<List<WorkOrderListResponseDTO>> GetAllAsync(
            CancellationToken cancellationToken = default);

        // Retrieve one complete work order with its related details.
        Task<WorkOrderResponseDTO?> GetByIdAsync(
            int id,
            CancellationToken cancellationToken = default);

        // Create a work order from a maintenance request.
        Task<WorkOrderResponseDTO?> CreateAsync(
            CreateWorkOrderDTO request,
            CancellationToken cancellationToken = default);

        // Accept, start, complete or cancel a work order.
        Task<WorkOrderResponseDTO?> UpdateStatusAsync(
            int id,
            UpdateWorkOrderStatusDTO request,
            CancellationToken cancellationToken = default);
    }
}