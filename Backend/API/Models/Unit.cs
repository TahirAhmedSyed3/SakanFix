namespace API.Models
{
    public class Unit
    {
        public int Id { get; set; }

        // Foreign key: which property contains this unit?
        public int PropertyId { get; set; }

        public string UnitNumber { get; set; } = string.Empty;

        public string Floor { get; set; } = string.Empty;

        public string UnitType { get; set; } = string.Empty; // e.g., Apartment, Office, Retail

        public decimal Area { get; set; } 

        public string Status { get; set; } = "Vacant"; // e.g., Available, Occupied, Under Maintenance

        // Navigation property: the property this unit belongs to.
        public Property Property { get; set; } = null!;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
