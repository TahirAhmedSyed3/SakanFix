using API.DTOs.MaintenanceRequests;

namespace API.Services.MaintenanceRequests
{
    // Defines the operations available for maintenance request management.
    public interface IMaintenanceRequestService
    {
        Task<List<MaintenanceRequestResponseDTO>> GetAllAsync(
            CancellationToken cancellationToken = default);

        Task<MaintenanceRequestResponseDTO?> GetByIdAsync(
            int id,
            CancellationToken cancellationToken = default);

        Task<MaintenanceRequestResponseDTO?> CreateAsync(
            CreateMaintenanceRequestDTO request,
            CancellationToken cancellationToken = default);

        // Owner or Manager assigns the category and priority.
        Task<bool> AssignDetailsAsync(
            int id,
            AssignMaintenanceDetailsDTO request,
            CancellationToken cancellationToken = default);
    }
}