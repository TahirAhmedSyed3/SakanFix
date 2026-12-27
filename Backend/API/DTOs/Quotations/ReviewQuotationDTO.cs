
namespace API.DTOs.Quotations
{
    // Used when an Owner or Manager rejects a quotation.
    public class ReviewQuotationDTO
    {
        public string Reason { get; set; } = string.Empty;
    }
}
