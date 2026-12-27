using API.DTOs.Quotations;

namespace API.Services.Quotations
{
    public interface IQuotationService
    {
        Task<bool> OpenForBiddingAsync(
            int maintenanceRequestId,
            CancellationToken cancellationToken = default);

        Task<List<QuotationResponseDTO>> GetForMaintenanceRequestAsync(
            int maintenanceRequestId,
            CancellationToken cancellationToken = default);

        Task<QuotationResponseDTO?> SubmitAsync(
            int maintenanceRequestId,
            SubmitQuotationDTO request,
            CancellationToken cancellationToken = default);

        Task<QuotationResponseDTO?> SelectAsync(
            int maintenanceRequestId,
            int quotationId,
            CancellationToken cancellationToken = default);

        Task<bool> RejectAllAsync(
            int maintenanceRequestId,
            ReviewQuotationDTO request,
            CancellationToken cancellationToken = default);
    }
}