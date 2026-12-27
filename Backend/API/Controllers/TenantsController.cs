using API.DTOs.Tenants;
using API.Services.Tenants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class TenantsController : ControllerBase
    {
        private readonly ITenantManagementService _tenantService;

        public TenantsController(ITenantManagementService tenantService)
        {
            _tenantService = tenantService;
        }

        // POST: api/Tenants/assign
        // Only Owners and Managers can assign tenants to units.
        [HttpPost("assign")]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> AssignTenant(
            AddTenantToUnitRequestDTO request,
            CancellationToken cancellationToken)
        {
            try
            {
                var result = await _tenantService.AddTenantToUnitAsync(
                    request,
                    cancellationToken);

                return Ok(result);
            }
            catch (KeyNotFoundException exception)
            {
                return NotFound(new { message = exception.Message });
            }
            catch (InvalidOperationException exception)
            {
                return BadRequest(new { message = exception.Message });
            }
        }

        // GET: api/Tenants/technicians
        // Returns active technicians in the selected organization.
        [HttpGet("technicians")]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> GetTechnicians(
            CancellationToken cancellationToken)
        {
            try
            {
                var technicians = await _tenantService.GetTechniciansAsync(
                    cancellationToken);

                return Ok(technicians);
            }
            catch (InvalidOperationException exception)
            {
                return BadRequest(new { message = exception.Message });
            }
        }
    }
}