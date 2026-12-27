
using API.DTOs.MaintenanceRequests;
using Microsoft.AspNetCore.Http;

namespace API.Services.MaintenanceAttachments
{
    public interface IMaintenanceAttachmentService
    {
        // Upload images to an accessible maintenance request.
        Task<List<MaintenanceAttachmentResponseDTO>?> UploadAsync(
            int requestId,
            List<IFormFile> files,
            CancellationToken cancellationToken = default);

        // Retrieve an image after checking the member's permissions.
        Task<(byte[] Content, string ContentType)?> GetImageAsync(
            int requestId,
            int attachmentId,
            CancellationToken cancellationToken = default);
    }
}
