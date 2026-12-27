using API.Services.TechnicianSpecialization;
using API.Services.TechnicianSpecializations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TechniciansController : ControllerBase
    {
        private readonly ITechnicianSpecializationService _specializationService;

        public TechniciansController(
            ITechnicianSpecializationService specializationService)
        {
            _specializationService = specializationService;
        }

        // GET: api/Technicians/5/specializations
        [HttpGet("{organizationMemberId:int}/specializations")]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> GetSpecializations(
            int organizationMemberId,
            CancellationToken cancellationToken)
        {
            try
            {
                var specializations = await _specializationService.GetAsync(
                    organizationMemberId,
                    cancellationToken);

                return Ok(new
                {
                    organizationMemberId,
                    specializations
                });
            }
            catch (KeyNotFoundException exception)
            {
                return NotFound(new { message = exception.Message });
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
        }

        // PUT: api/Technicians/5/specializations
        [HttpPut("{organizationMemberId:int}/specializations")]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> UpdateSpecializations(
            int organizationMemberId,
            [FromBody] UpdateTechnicianSpecializationsDTO request,
            CancellationToken cancellationToken)
        {
            try
            {
                var specializations = await _specializationService.UpdateAsync(
                    organizationMemberId,
                    request.Specializations,
                    cancellationToken);

                return Ok(new
                {
                    message = "Technician specializations updated successfully.",
                    organizationMemberId,
                    specializations
                });
            }
            catch (KeyNotFoundException exception)
            {
                return NotFound(new { message = exception.Message });
            }
            catch (ArgumentException exception)
            {
                return BadRequest(new { message = exception.Message });
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
        }
    }
}