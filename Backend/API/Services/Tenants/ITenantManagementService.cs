using API.DTOs.Tenants;

namespace API.Services.Tenants
{
    public interface ITenantManagementService
    {
        Task<TenantAssignmentResponseDTO> AddTenantToUnitAsync(
            AddTenantToUnitRequestDTO request,
            CancellationToken cancellationToken = default);

        Task<List<TechnicianOptionDTO>> GetTechniciansAsync(
            CancellationToken cancellationToken = default);
    }
}