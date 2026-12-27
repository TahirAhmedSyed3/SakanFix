
using Microsoft.EntityFrameworkCore.Metadata.Internal;

namespace API.Models
{
    public class Organization
    {
        public int Id { get; set; }

        public string Name { get; set; } = string.Empty;

        public string? CommercialRegisterNumber { get; set; }

        public string? Email { get; set; }

        public string? PhoneNumber { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // An organization can have multiple members.
        public ICollection<OrganizationMember> Members { get; set; }
            = new List<OrganizationMember>();

        // An organization can manage multiple properties.
        public ICollection<Property> Properties { get; set; }
            = new List<Property>();
    }
}
