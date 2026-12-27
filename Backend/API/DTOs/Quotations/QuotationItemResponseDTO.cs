
namespace API.DTOs.Quotations
{
    public class QuotationItemResponseDTO
    {
        public int Id { get; set; }

        public string Description { get; set; } = string.Empty;

        public decimal Quantity { get; set; }

        public decimal UnitPrice { get; set; }

        public decimal TotalPrice { get; set; }
    }
}
