
using Microsoft.AspNetCore.Http;

namespace API.Services.FileStorage
{
    // Defines operations for saving, reading and deleting uploaded files.
    public interface IFileStorageService
    {
        Task<string> SaveAsync(
            IFormFile file,
            CancellationToken cancellationToken = default);

        // Reads a privately stored file and returns its bytes.
        Task<byte[]?> ReadAsync(
            string filePath,
            CancellationToken cancellationToken = default);

        Task DeleteAsync(
            string filePath,
            CancellationToken cancellationToken = default);
    }
}
