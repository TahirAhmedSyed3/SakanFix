
namespace API.DTOs.WorkOrders
{
    // Information about a photo uploaded as work order evidence.
    public class WorkOrderAttachmentResponseDTO
    {
        public int Id { get; set; }

        public string FileType { get; set; } = string.Empty;

        public DateTime UploadedAt { get; set; }

        public string UploadedByName { get; set; } = string.Empty;
    }
}
