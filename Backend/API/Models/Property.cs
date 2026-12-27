namespace API.Models
{
    public class Property
    {
        public int Id { get; set; }

        // Foreign key: which organization owns/manages this property?
        public int OrganizationId { get; set; }

        public string Name { get; set; } = string.Empty;

        public string Address { get; set; } = string.Empty;

        public string City { get; set; } = string.Empty;

        public string PropertyType { get; set; } = string.Empty; // e.g., Residential, Commercial, Industrial

        public bool IsActive { get; set; } = true;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Foreign key: which organization owns/manages this property?
        public Organization Organization { get; set; } = null!;

        // One property can contain multiple units

        public ICollection<Unit> Units { get; set; } = new List<Unit>();


    }
}
