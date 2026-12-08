
namespace API.Models
{
    public class RefreshToken
    {
        public int Id { get; set; }

        // User who owns this refresh token.
        public int UserId { get; set; }

        public ApplicationUser User { get; set; } = null!;

        // Store the hash, never the original token.
        public string TokenHash { get; set; } = string.Empty;

        // Groups tokens belonging to one login session.
        public Guid TokenFamilyId { get; set; }

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public DateTime ExpiresAt { get; set; }

        public DateTime? RevokedAt { get; set; }

        // Identifies the replacement token after rotation.
        public string? ReplacedByTokenHash { get; set; }
    }
}
