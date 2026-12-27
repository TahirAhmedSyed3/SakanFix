using API.DTOs.WorkOrders;
using API.Services.WorkOrderAttachments;
using API.Services.WorkOrders;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class WorkOrdersController : ControllerBase
    {
        private readonly IWorkOrderService _workOrderService;
        private readonly IWorkOrderAttachmentService _attachmentService;

        public WorkOrdersController(
        IWorkOrderService workOrderService,
        IWorkOrderAttachmentService attachmentService)
        {
            _workOrderService = workOrderService;
            _attachmentService = attachmentService;
        }

        // GET: api/WorkOrders
        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken cancellationToken)
        {
            var workOrders = await _workOrderService.GetAllAsync(cancellationToken);

            return Ok(workOrders);
        }

        // GET: api/WorkOrders/1
        [HttpGet("{id}")]
        public async Task<IActionResult> GetById(
            int id,
            CancellationToken cancellationToken)
        {
            var workOrder = await _workOrderService.GetByIdAsync(
                id,
                cancellationToken);

            if (workOrder == null)
                return NotFound(new { message = "Work order not found." });

            return Ok(workOrder);
        }

        // POST: api/WorkOrders
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] CreateWorkOrderDTO request,
            CancellationToken cancellationToken)
        {
            var workOrder = await _workOrderService.CreateAsync(
                request,
                cancellationToken);

            if (workOrder == null)
                return BadRequest(new
                {
                    message = "Unable to create work order. Check the maintenance request, technician, and your organization role."
                });

            return CreatedAtAction(
                nameof(GetById),
                new { id = workOrder.Id },
                workOrder);
        }

        // PATCH: api/WorkOrders/1/status
        [HttpPatch("{id}/status")]
        public async Task<IActionResult> UpdateStatus(
            int id,
            [FromBody] UpdateWorkOrderStatusDTO request,
            CancellationToken cancellationToken)
        {
            var workOrder = await _workOrderService.UpdateStatusAsync(
                id,
                request,
                cancellationToken);

            if (workOrder == null)
                return BadRequest(new
                {
                    message = "Unable to update work order. Check the work order, your role, and the requested status transition."
                });

            return Ok(workOrder);
        }

        // POST: /api/WorkOrders/1/attachments
        [HttpPost("{id:int}/attachments")]
        [RequestSizeLimit(26 * 1024 * 1024)]
        public async Task<IActionResult> UploadAttachments(
            int id,
            [FromForm] List<IFormFile> files,
            CancellationToken cancellationToken)
        {
            var attachments = await _attachmentService.UploadAsync(
                id,
                files,
                cancellationToken);

            if (attachments == null)
            {
                return BadRequest(new
                {
                    message = "Upload failed. Check your access, work order status, and image files. Maximum five images, 5 MB each."
                });
            }

            return Ok(attachments);
        }

        // GET: /api/WorkOrders/1/attachments/1
        [HttpGet("{id:int}/attachments/{attachmentId:int}")]
        public async Task<IActionResult> GetAttachment(
            int id,
            int attachmentId,
            CancellationToken cancellationToken)
        {
            var image = await _attachmentService.GetImageAsync(
                id,
                attachmentId,
                cancellationToken);

            if (image == null)
            {
                return NotFound(new
                {
                    message = "Attachment not found."
                });
            }

            Response.Headers["X-Content-Type-Options"] = "nosniff";

            return File(
                image.Value.Content,
                image.Value.ContentType);
        }
    }
}