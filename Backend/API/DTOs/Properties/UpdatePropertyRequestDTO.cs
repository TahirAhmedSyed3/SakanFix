namespace API.DTOs.Properties
{
    public class UpdatePropertyRequestDTO
    {
        public string Name { get; set; } = string.Empty;
        public string Address { get; set; } = string.Empty;
        public string City { get; set; } = string.Empty;
        public string PropertyType { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }
}
