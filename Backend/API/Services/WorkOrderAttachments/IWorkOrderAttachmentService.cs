using API.DTOs.WorkOrders;
using Microsoft.AspNetCore.Http;

namespace API.Services.WorkOrderAttachments
{
    public interface IWorkOrderAttachmentService
    {
        Task<List<WorkOrderAttachmentResponseDTO>?> UploadAsync(
            int workOrderId,
            List<IFormFile> files,
            CancellationToken cancellationToken = default);

        Task<(byte[] Content, string ContentType)?> GetImageAsync(
            int workOrderId,
            int attachmentId,
            CancellationToken cancellationToken = default);
    }
}