using API.DTOs.Organizations;

namespace API.Services.Organizations
{
    public interface IOrganizationService
    {
        Task<CreateOrganizationResponseDTO> CreateAsync(
            int userId,
            CreateOrganizationRequestDTO request);

        Task<List<CreateOrganizationResponseDTO>> GetMyOrganizationsAsync(
            int userId);
    }
}
