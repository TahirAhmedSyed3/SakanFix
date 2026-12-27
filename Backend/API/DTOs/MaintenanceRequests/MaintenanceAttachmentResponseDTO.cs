
namespace API.DTOs.MaintenanceRequests
{
    // Information returned to the frontend for each uploaded photo.
    public class MaintenanceAttachmentResponseDTO
    {
        public int Id { get; set; }

        // Authenticated API URL used to retrieve the image.
        public string FileUrl { get; set; } = string.Empty;

        public string FileType { get; set; } = string.Empty;

        public DateTime UploadedAt { get; set; }

        public string UploadedByName { get; set; } = string.Empty;
    }
}
