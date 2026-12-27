
namespace API.DTOs.Quotations
{
    // One cost item in the Technician's quotation.
    public class QuotationItemDTO
    {
        public string Description { get; set; } = string.Empty;

        public decimal Quantity { get; set; }

        public decimal UnitPrice { get; set; }
    }
}
