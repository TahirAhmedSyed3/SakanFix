
using API.DTOs.Properties;
using API.Services.Properties;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class PropertiesController : ControllerBase
    {
        private readonly IPropertyService _propertyService;

        public PropertiesController(IPropertyService propertyService)
        {
            _propertyService = propertyService;
        }

        // GET: api/Properties
        // All authenticated organization members can view properties.
        [HttpGet]
        public async Task<IActionResult> GetAll(
            CancellationToken cancellationToken)
        {
            var properties = await _propertyService.GetAllAsync(
                cancellationToken);

            return Ok(properties);
        }

        // GET: api/Properties/5
        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(
            int id,
            CancellationToken cancellationToken)
        {
            var property = await _propertyService.GetByIdAsync(
                id, cancellationToken);

            if (property == null)
                return NotFound();

            return Ok(property);
        }

        // POST: api/Properties
        // Owners and Managers can create properties.
        [HttpPost]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> Create(
            CreatePropertyRequestDTO request,
            CancellationToken cancellationToken)
        {
            var property = await _propertyService.CreateAsync(
                request, cancellationToken);

            if (property == null)
                return Forbid();

            return CreatedAtAction(
                nameof(GetById),
                new { id = property.Id },
                property);
        }

        // PUT: api/Properties/5
        // Owners and Managers can update properties.
        [HttpPut("{id:int}")]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> Update(
            int id,
            UpdatePropertyRequestDTO request,
            CancellationToken cancellationToken)
        {
            var property = await _propertyService.UpdateAsync(
                id, request, cancellationToken);

            if (property == null)
                return NotFound();

            return Ok(property);
        }

        // DELETE: api/Properties/5
        // Owners and Managers can deactivate properties.
        [HttpDelete("{id:int}")]
        [Authorize(Policy = "RequireOwnerOrManager")]
        public async Task<IActionResult> Delete(
            int id,
            CancellationToken cancellationToken)
        {
            var success = await _propertyService.DeleteAsync(
                id, cancellationToken);

            if (!success)
                return NotFound();

            return NoContent();
        }
    }
}
