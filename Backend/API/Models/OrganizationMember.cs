namespace API.Models
{
    public class OrganizationMember
    {
        public int Id { get; set; }

        //Organization Relationship
        public int OrganizationId { get; set; }

        public Organization Organization { get; set; } = null!;

        //User Relationship

        public int UserId { get; set; }

        public ApplicationUser User { get; set; } = null!;

        //User's role inside this organization

        public string Role { get; set; } = string.Empty;

        public DateTime JoinedAt { get; set; } = DateTime.UtcNow;

        public bool IsActive { get; set; } = true;

        // Technician specializations within this organization.
        public ICollection<OrganizationMemberSpecialization> Specializations { get; set; }
            = new List<OrganizationMemberSpecialization>();
    }
}
