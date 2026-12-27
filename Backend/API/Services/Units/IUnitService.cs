
using API.DTOs.Units;

namespace API.Services.Units
{
    public interface IUnitService
    {
        Task<List<UnitResponseDTO>> GetAllAsync(
            CancellationToken cancellationToken = default);

        Task<UnitResponseDTO?> GetByIdAsync(
            int id,
            CancellationToken cancellationToken = default);

        Task<UnitResponseDTO?> CreateAsync(
            CreateUnitRequestDTO request,
            CancellationToken cancellationToken = default);

        Task<UnitResponseDTO?> UpdateAsync(
            int id,
            UpdateUnitRequestDTO request,
            CancellationToken cancellationToken = default);

        Task<bool> DeleteAsync(
            int id,
            CancellationToken cancellationToken = default);

        // Return only the units assigned to the currently logged-in tenant.
        Task<List<UnitResponseDTO>> GetMyAssignedUnitsAsync(
            CancellationToken cancellationToken = default);
    }
}
