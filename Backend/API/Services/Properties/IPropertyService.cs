using API.DTOs.Properties;

namespace API.Services.Properties
{
    public interface IPropertyService
    {
        Task<List<PropertyResponseDTO>> GetAllAsync(
            CancellationToken cancellationToken = default);

        Task<PropertyResponseDTO?> GetByIdAsync(
           int id,
           CancellationToken cancellationToken = default);

        Task<PropertyResponseDTO?> CreateAsync(
        CreatePropertyRequestDTO request,
        CancellationToken cancellationToken = default);

        Task<PropertyResponseDTO?> UpdateAsync(
          int id,
          UpdatePropertyRequestDTO request,
          CancellationToken cancellationToken = default);

        Task<bool> DeleteAsync(
           int id,
           CancellationToken cancellationToken = default);
    }
}
