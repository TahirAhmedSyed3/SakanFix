namespace API.Models
{
    public class UnitTenant
    {
        public int Id { get; set; }

        public int UnitId { get; set; }
        public Unit Unit { get; set; } = null!;

        public int OrganizationMemberId { get; set; }
        public OrganizationMember OrganizationMember { get; set; } = null!;

        public DateTime StartDate { get; set; } = DateTime.UtcNow;

        public DateTime? EndDate { get; set; }

        public bool IsActive { get; set; } = true;
    }
}
