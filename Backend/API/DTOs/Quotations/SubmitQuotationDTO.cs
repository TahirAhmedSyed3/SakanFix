
namespace API.DTOs.Quotations
{
    // Submitted by the assigned Technician.
    public class SubmitQuotationDTO
    {
        public List<QuotationItemDTO> Items { get; set; }
            = new List<QuotationItemDTO>();

        public string WorkDescription { get; set; } = string.Empty;
    }
}
