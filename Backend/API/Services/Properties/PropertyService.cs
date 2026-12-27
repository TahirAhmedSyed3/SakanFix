using API.Data;
using API.DTOs.Properties;
using API.Models;
using API.Services.Organizations;
using Microsoft.EntityFrameworkCore;

namespace API.Services.Properties
{
    public class PropertyService : IPropertyService
    {
        private readonly ApplicationDbContext _context;
        private readonly ICurrentOrganization _currentOrganization;

        public PropertyService(
            ApplicationDbContext context,
            ICurrentOrganization currentOrganization)
        {
            _context = context;
            _currentOrganization = currentOrganization;
        }

        public async Task<List<PropertyResponseDTO>> GetAllAsync(CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(cancellationToken);

            if(organization == null)
            {
                return new List<PropertyResponseDTO>();
            }

            return await _context.Properties
                .Where(property => property.OrganizationId == organization.OrganizationId)
                .Select(property => MapToDTO(property))
                .ToListAsync(cancellationToken);
        }

        public async Task<PropertyResponseDTO?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(cancellationToken);

            if (organization == null)
            {
                return null;
            }

            var property = await _context.Properties
                .FirstOrDefaultAsync(
                    property =>
                        property.Id == id &&
                        property.OrganizationId == organization.OrganizationId,
                    cancellationToken);

            return property == null ? null : MapToDTO(property);

        }
        public async Task<PropertyResponseDTO?> CreateAsync(CreatePropertyRequestDTO request, CancellationToken cancellationToken = default)
        {

            var organization = await _currentOrganization.GetAsync(cancellationToken);

            if (organization == null)   
                return null;

            var property = new Property
            {
                OrganizationId = organization.OrganizationId,
                Name = request.Name,
                Address = request.Address,
                City = request.City,
                PropertyType = request.PropertyType.Trim(),
            };

            _context.Properties.Add(property);

            await _context.SaveChangesAsync(cancellationToken);

            return MapToDTO(property);

        }

 

        public async Task<PropertyResponseDTO?> UpdateAsync(int id, UpdatePropertyRequestDTO request, CancellationToken cancellationToken = default)
        {

            var organization = await _currentOrganization.GetAsync(cancellationToken);

           if (organization == null) return null;

           var property = await _context.Properties
                .FirstOrDefaultAsync(
                    property =>
                        property.Id == id &&
                        property.OrganizationId == organization.OrganizationId,
                    cancellationToken);

            if (property == null)
                return null;

            property.Name = request.Name.Trim();
            property.Address = request.Address.Trim();
            property.City = request.City.Trim();
            property.PropertyType = request.PropertyType.Trim();
            property.IsActive = request.IsActive;

            await _context.SaveChangesAsync(cancellationToken);

            return MapToDTO(property);
        }

        public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken = default)
        {
            var organization = await _currentOrganization.GetAsync(cancellationToken);
            if (organization == null) return false;
            var property = await _context.Properties
                .FirstOrDefaultAsync(
                    property =>
                        property.Id == id &&
                        property.OrganizationId == organization.OrganizationId,
                    cancellationToken);
            if (property == null)
                return false;
            // Soft delete: keep the database record but mark it inactive.
            property.IsActive = false;

            await _context.SaveChangesAsync(cancellationToken);

            return true;
        }
        private static PropertyResponseDTO MapToDTO(Property property)
        {
            return new PropertyResponseDTO
            {
                Id = property.Id,
                OrganizationId = property.OrganizationId,
                Name = property.Name,
                Address = property.Address,
                City = property.City,
                PropertyType = property.PropertyType,
                IsActive = property.IsActive,
                CreatedAt = property.CreatedAt
            };
        }
    }
}
