namespace API.DTOs.Units
{
    public class UnitResponseDTO
    {
        public int Id { get; set; }

        public int PropertyId { get; set; }

        public string UnitNumber { get; set; } = string.Empty;

        public string? Floor { get; set; }

        public string UnitType { get; set; } = string.Empty;

        public decimal Area { get; set; }

        public string Status { get; set; } = string.Empty;
    }
}
