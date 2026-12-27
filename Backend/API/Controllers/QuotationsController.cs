using API.DTOs.Quotations;
using API.Services.Quotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers
{
    [Route("api/maintenance-requests/{maintenanceRequestId:int}/quotations")]
    [ApiController]
    [Authorize]
    public class QuotationsController : ControllerBase
    {
        private readonly IQuotationService _quotationService;

        public QuotationsController(IQuotationService quotationService)
        {
            _quotationService = quotationService;
        }

        // Owner / Manager: publish a request for bidding.
        [HttpPatch("open")]
        public async Task<IActionResult> OpenForBidding(
            int maintenanceRequestId,
            CancellationToken cancellationToken)
        {
            var result = await _quotationService.OpenForBiddingAsync(
                maintenanceRequestId, cancellationToken);

            if (!result)
                return BadRequest(new
                {
                    message = "Unable to open this request for bidding. Verify that it is submitted, belongs to your organization, and has no Work Order."
                });

            return Ok(new { message = "Maintenance request opened for bidding." });
        }

        // Owner / Manager: compare quotations.
        [HttpGet]
        public async Task<IActionResult> GetAll(
            int maintenanceRequestId,
            CancellationToken cancellationToken)
        {
            var result = await _quotationService.GetForMaintenanceRequestAsync(
                maintenanceRequestId, cancellationToken);

            return Ok(result);
        }

        // Technician: submit or revise their quotation.
        [HttpPost]
        public async Task<IActionResult> Submit(
            int maintenanceRequestId,
            [FromBody] SubmitQuotationDTO request,
            CancellationToken cancellationToken)
        {
            var result = await _quotationService.SubmitAsync(
                maintenanceRequestId, request, cancellationToken);

            if (result == null)
                return BadRequest(new
                {
                    message = "Unable to submit quotation. Verify that the request is open for bidding and that your quotation details are valid."
                });

            return Ok(result);
        }

        // Owner / Manager: select a quotation and create a Work Order.
        [HttpPatch("{quotationId:int}/select")]
        public async Task<IActionResult> Select(
            int maintenanceRequestId,
            int quotationId,
            CancellationToken cancellationToken)
        {
            var result = await _quotationService.SelectAsync(
                maintenanceRequestId, quotationId, cancellationToken);

            if (result == null)
                return BadRequest(new
                {
                    message = "Unable to select this quotation. Verify that it is pending and belongs to this open request."
                });

            return Ok(result);
        }

        // Owner / Manager: reject all submitted quotations.
        [HttpPatch("reject-all")]
        public async Task<IActionResult> RejectAll(
            int maintenanceRequestId,
            [FromBody] ReviewQuotationDTO request,
            CancellationToken cancellationToken)
        {
            var result = await _quotationService.RejectAllAsync(
                maintenanceRequestId, request, cancellationToken);

            if (!result)
                return BadRequest(new
                {
                    message = "Unable to reject quotations. Verify that the request is open for bidding and has pending quotations."
                });

            return Ok(new
            {
                message = "All pending quotations were rejected. The request has returned to Submitted."
            });
        }
    }
}