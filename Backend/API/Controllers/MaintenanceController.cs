
using API.DTOs.MaintenanceRequests;
using API.Services.MaintenanceRequests;
using API.Services.MaintenanceAttachments;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers
{
    // Identifies this class as an API controller.
    [ApiController]

    // All endpoints start with /api/MaintenanceRequests.
    [Route("api/[controller]")]

    // Only authenticated users can access these endpoints.
    [Authorize]
    public class MaintenanceRequestsController : ControllerBase
    {
        // Handles maintenance request business logic.
        private readonly IMaintenanceRequestService _maintenanceRequestService;

        // Handles maintenance photo uploads and secure image retrieval.
        private readonly IMaintenanceAttachmentService _attachmentService;

        // ASP.NET Core injects both required services.
        public MaintenanceRequestsController(
            IMaintenanceRequestService maintenanceRequestService,
            IMaintenanceAttachmentService attachmentService)
        {
            _maintenanceRequestService = maintenanceRequestService;
            _attachmentService = attachmentService;
        }

        // =========================================================
        // 1. GET ALL MAINTENANCE REQUESTS
        // =========================================================

        // GET: /api/MaintenanceRequests
        [HttpGet]
        public async Task<IActionResult> GetAll(
            CancellationToken cancellationToken)
        {
            var requests = await _maintenanceRequestService.GetAllAsync(
                cancellationToken);

            return Ok(requests);
        }

        // =========================================================
        // 2. GET ONE MAINTENANCE REQUEST
        // =========================================================

        // GET: /api/MaintenanceRequests/5
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(
            int id,
            CancellationToken cancellationToken)
        {
            var request = await _maintenanceRequestService.GetByIdAsync(
                id,
                cancellationToken);

            if (request == null)
            {
                return NotFound(new
                {
                    message = "Maintenance request not found."
                });
            }

            return Ok(request);
        }

        // =========================================================
        // 3. CREATE MAINTENANCE REQUEST
        // =========================================================

        // POST: /api/MaintenanceRequests
        // Tenant submits unit, title, and description.
        // Category and priority are assigned by Owner/Manager later.
        [HttpPost]
        public async Task<IActionResult> Create(
            [FromBody] CreateMaintenanceRequestDTO request,
            CancellationToken cancellationToken)
        {
            var createdRequest = await _maintenanceRequestService.CreateAsync(
                request,
                cancellationToken);

            if (createdRequest == null)
            {
                return BadRequest(new
                {
                    message =
                        "Unable to create the maintenance request. " +
                        "Check your access, unit assignment, and submitted information."
                });
            }

            return CreatedAtAction(
                nameof(GetById),
                new { id = createdRequest.Id },
                createdRequest
            );
        }

        // =========================================================
        // 4. ASSIGN MAINTENANCE CATEGORY AND PRIORITY
        // =========================================================

        // PATCH: /api/MaintenanceRequests/5/details
        // Only Owners and Managers can assign these details.
        [HttpPatch("{id:int}/details")]
        public async Task<IActionResult> AssignDetails(
            int id,
            [FromBody] AssignMaintenanceDetailsDTO request,
            CancellationToken cancellationToken)
        {
            var result = await _maintenanceRequestService.AssignDetailsAsync(
                id,
                request,
                cancellationToken);

            if (!result)
            {
                return BadRequest(new
                {
                    message =
                        "Unable to assign maintenance details. " +
                        "Check your permissions, request status, category, and priority."
                });
            }

            return Ok(new
            {
                message =
                    "Maintenance category and priority assigned successfully."
            });
        }

        // =========================================================
        // 5. UPLOAD MAINTENANCE REQUEST PHOTOS
        // =========================================================

        // POST: /api/MaintenanceRequests/5/attachments
        // Send images using multipart/form-data with the field name "files".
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
                    message =
                        "Upload failed. Check the request, your access, and the image files. " +
                        "Maximum five images, 5 MB each."
                });
            }

            return Ok(attachments);
        }

        // =========================================================
        // 6. VIEW / DOWNLOAD MAINTENANCE REQUEST PHOTO
        // =========================================================

        // GET: /api/MaintenanceRequests/5/attachments/10
        // Returns the actual image rather than exposing its disk location.
        [HttpGet("{id:int}/attachments/{attachmentId:int}")]
        public async Task<IActionResult> GetAttachment(
            int id,
            int attachmentId,
            CancellationToken cancellationToken)
        {
            // The service checks organization membership and permissions.
            var image = await _attachmentService.GetImageAsync(
                id,
                attachmentId,
                cancellationToken);

            // Return 404 if the image does not exist or access is not permitted.
            if (image == null)
            {
                return NotFound(new
                {
                    message = "Attachment not found."
                });
            }

            // Prevent browsers from interpreting the image as another content type.
            Response.Headers["X-Content-Type-Options"] = "nosniff";

            // Return the image bytes with the correct MIME type.
            return File(
                image.Value.Content,
                image.Value.ContentType
            );
        }
    }
}
