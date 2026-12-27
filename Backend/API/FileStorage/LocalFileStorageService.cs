
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;

namespace API.Services.FileStorage
{
    // Stores uploaded files on the server's local disk.
    public class LocalFileStorageService : IFileStorageService
    {
        private readonly string _storageRoot;

        public LocalFileStorageService(IWebHostEnvironment environment)
        {
            // Keep uploaded files outside wwwroot so they aren't publicly accessible.
            _storageRoot = Path.Combine(
                environment.ContentRootPath,
                "App_Data",
                "uploads");
        }

        public async Task<string> SaveAsync(
            IFormFile file,
            CancellationToken cancellationToken = default)
        {
            string folderPath = Path.Combine(_storageRoot, "maintenance");
            Directory.CreateDirectory(folderPath);

            // Generate our own filename instead of trusting the uploaded filename.
            string extension = file.ContentType.ToLowerInvariant() switch
            {
                "image/jpeg" => ".jpg",
                "image/png" => ".png",
                "image/webp" => ".webp",
                _ => throw new InvalidOperationException("Unsupported image type.")
            };

            string fileName = $"{Guid.NewGuid()}{extension}";
            string fullPath = Path.Combine(folderPath, fileName);

            await using (var stream = new FileStream(
                fullPath,
                FileMode.CreateNew,
                FileAccess.Write,
                FileShare.None))
            {
                await file.CopyToAsync(stream, cancellationToken);
            }

            return $"maintenance/{fileName}";
        }

        // Read an image from private storage.
        public async Task<byte[]?> ReadAsync(
            string filePath,
            CancellationToken cancellationToken = default)
        {
            string fullPath = GetSafeFullPath(filePath);

            // Return null if the image no longer exists on disk.
            if (!File.Exists(fullPath))
            {
                return null;
            }

            return await File.ReadAllBytesAsync(
                fullPath,
                cancellationToken);
        }

        public Task DeleteAsync(
            string filePath,
            CancellationToken cancellationToken = default)
        {
            string fullPath = GetSafeFullPath(filePath);

            if (File.Exists(fullPath))
            {
                File.Delete(fullPath);
            }

            return Task.CompletedTask;
        }

        // Ensure a stored path cannot access files outside our uploads folder.
        private string GetSafeFullPath(string filePath)
        {
            string fullPath = Path.GetFullPath(
                Path.Combine(
                    _storageRoot,
                    filePath.Replace('/', Path.DirectorySeparatorChar)));

            string rootWithSeparator = Path.GetFullPath(_storageRoot)
                + Path.DirectorySeparatorChar;

            if (!fullPath.StartsWith(
                rootWithSeparator,
                StringComparison.OrdinalIgnoreCase))
            {
                throw new InvalidOperationException("Invalid file path.");
            }

            return fullPath;
        }
    }
}
