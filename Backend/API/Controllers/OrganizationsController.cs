
using System.Security.Claims;
using API.DTOs.Organizations;
using API.Services.Organizations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class OrganizationsController : ControllerBase
    {
        private readonly IOrganizationService _organizationService;
        private readonly ICurrentOrganization _currentOrganization;

        public OrganizationsController(
            IOrganizationService organizationService,
            ICurrentOrganization currentOrganization)
        {
            _organizationService = organizationService;
            _currentOrganization = currentOrganization;
        }

        [HttpPost]
        public async Task<IActionResult> CreateOrganization(
    CreateOrganizationRequestDTO request)
        {
            // Get the authenticated user's ID from the JWT.
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);

            if (userIdClaim == null ||
                !int.TryParse(userIdClaim.Value, out var userId))
            {
                return Unauthorized();
            }

            // Create the organization.
            var organization = await _organizationService.CreateAsync(
                userId,
                request);

            // Return HTTP 201 Created.
            return CreatedAtAction(
                nameof(CreateOrganization),
                new { id = organization.Id },
                organization);
        }

        [HttpGet("my-organizations")]
        public async Task<IActionResult> GetMyOrganizations()
        {
            // Get the authenticated user's ID from the JWT.
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier);

            if(userIdClaim == null ||
                !int.TryParse(userIdClaim.Value, out var userId))
            {
                return Unauthorized();
            }

            // Retrieve organizations belonging to this user
            var organizations = await _organizationService.GetMyOrganizationsAsync(userId);

            return Ok(organizations);
        }

        [HttpGet("current-context")]
        public async Task<IActionResult> GetCurrentOrganization(
    [FromHeader(Name = "X-Organization-Id")] string? organizationId)
        {
            if (string.IsNullOrWhiteSpace(organizationId))
            {
                return BadRequest("X-Organization-Id header is required.");
            }

            var organization = await _currentOrganization.GetAsync();

            if (organization == null)
            {
                return Forbid();
            }

            return Ok(organization);
        }



       

    }
}