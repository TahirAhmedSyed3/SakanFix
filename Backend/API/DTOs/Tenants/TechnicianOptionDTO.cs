namespace API.DTOs.Tenants
{
    public class TechnicianOptionDTO
    {
        public int OrganizationMemberId { get; set; }

        public string FullName { get; set; } = string.Empty;

        public string Email { get; set; } = string.Empty;

        public List<string> Specializations { get; set; } = new();
    }
}