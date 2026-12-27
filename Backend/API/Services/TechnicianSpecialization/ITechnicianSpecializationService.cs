namespace API.Services.TechnicianSpecialization
{
    public interface ITechnicianSpecializationService
    {
        Task<List<string>> GetAsync(
           int organizationMemberId,
           CancellationToken cancellationToken = default);

        Task<List<string>> UpdateAsync(
            int organizationMemberId,
            List<string> specializations,
            CancellationToken cancellationToken = default);
    }
}
