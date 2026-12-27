
using API.DTOs.Units;
using API.Services.Units;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class UnitsController : ControllerBase
    {
        private readonly IUnitService _unitService;

        public UnitsController(IUnitService unitService)
        {
            _unitService = unitService;
        }

        // GET: api/Units
        // All authenticated organization members can view units.
        // GET: api/Units
        [HttpGet]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> GetAll(
            CancellationToken cancellationToken)
        {
            var units = await _unitService.GetAllAsync(
                cancellationToken);

            return Ok(units);
        }

        // GET: api/Units/5
        // GET: api/Units/5
        [HttpGet("{id:int}")]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> GetById(
            int id,
            CancellationToken cancellationToken)
        {
            var unit = await _unitService.GetByIdAsync(
                id, cancellationToken);

            if (unit == null)
                return NotFound();

            return Ok(unit);
        }

        // POST: api/Units
        // Owners and Managers can create units.
        [HttpPost]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> Create(
            CreateUnitRequestDTO request,
            CancellationToken cancellationToken)
        {
            var unit = await _unitService.CreateAsync(
                request, cancellationToken);

            if (unit == null)
                return NotFound("Property not found in your organization.");

            return CreatedAtAction(
                nameof(GetById),
                new { id = unit.Id },
                unit);
        }

        // GET: api/Units/my-assigned-units
        // Tenants can retrieve only the units assigned to them.
        [HttpGet("my-assigned-units")]
        public async Task<IActionResult> GetMyAssignedUnits(
            CancellationToken cancellationToken)
        {
            var units = await _unitService.GetMyAssignedUnitsAsync(
                cancellationToken);

            return Ok(units);
        }

        // PUT: api/Units/5
        // Owners and Managers can update units.
        [HttpPut("{id:int}")]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> Update(
            int id,
            UpdateUnitRequestDTO request,
            CancellationToken cancellationToken)
        {
            var unit = await _unitService.UpdateAsync(
                id, request, cancellationToken);

            if (unit == null)
                return NotFound();

            return Ok(unit);
        }

        // DELETE: api/Units/5
        // Owners and Managers can delete units.
        [HttpDelete("{id:int}")]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> Delete(
            int id,
            CancellationToken cancellationToken)
        {
            var success = await _unitService.DeleteAsync(
                id, cancellationToken);

            if (!success)
                return NotFound();

            return NoContent();
        }
    }
}
