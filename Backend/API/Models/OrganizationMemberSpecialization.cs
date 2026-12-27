
namespace API.Models
{
    // Stores the maintenance categories a technician can handle
    // within a particular organization.
    public class OrganizationMemberSpecialization
    {
        public int Id { get; set; }

        public int OrganizationMemberId { get; set; }

        public OrganizationMember OrganizationMember { get; set; } = null!;

        public string Specialization { get; set; } = string.Empty;
    }
}
