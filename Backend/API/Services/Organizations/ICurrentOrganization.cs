namespace API.Services.Organizations
{
    public interface ICurrentOrganization
    {
        Task<CurrentOrganizationInfo?> GetAsync(
            CancellationToken cancellationToken = default);
    }

    public record CurrentOrganizationInfo(
        int OrganizationId,
        int UserId,
        string Role
    );
}