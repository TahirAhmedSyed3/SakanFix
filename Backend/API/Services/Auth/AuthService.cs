
using API.Data;
using API.DTOs.Auth;
using API.Models;
using API.Results;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Data;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace API.Services.Auth
{
    public class AuthService : IAuthService
    {
        // UserManager handles user creation, password hashing,
        // password verification and other Identity operations.
        private readonly UserManager<ApplicationUser> _userManager;

        // ApplicationDbContext allows us to save and retrieve refresh tokens.
        private readonly ApplicationDbContext _context;

        // IConfiguration reads our JWT settings from configuration and User Secrets.
        private readonly IConfiguration _configuration;

        // Constructor: ASP.NET Core injects these dependencies automatically.
        public AuthService(
            UserManager<ApplicationUser> userManager,
            ApplicationDbContext context,
            IConfiguration configuration)
        {
            _userManager = userManager;
            _context = context;
            _configuration = configuration;
        }

        // =========================================================
        // 1. REGISTER
        // =========================================================

        public async Task<AuthResult> RegisterAsync(RegisterRequestDTO request)
        {
            // Check whether an account already exists with this email.
            var existingUser = await _userManager.FindByEmailAsync(request.Email);

            if (existingUser != null)
            {
                throw new InvalidOperationException(
                    "An account with this email already exists.");
            }

            // Create the new user object.
            var user = new ApplicationUser
            {
                UserName = request.Email,
                Email = request.Email,
                FullName = request.FullName,
                CreatedAt = DateTime.UtcNow,
                IsActive = true
            };

            // Identity automatically hashes the password before storing it.
            // Never store a user's original password in the database.
            var result = await _userManager.CreateAsync(user, request.Password);

            // If registration fails, collect and return Identity validation errors.
            if (!result.Succeeded)
            {
                var errors = string.Join(
                    ", ",
                    result.Errors.Select(error => error.Description));

                throw new InvalidOperationException(errors);
            }

            // Registration succeeded.
            // Generate an access token and a refresh token for the new user.
            return await CreateAuthResultAsync(user);
        }

        // =========================================================
        // 2. LOGIN
        // =========================================================

        public async Task<AuthResult> LoginAsync(LoginRequestDTO request)
        {
            // Find the account using the submitted email.
            var user = await _userManager.FindByEmailAsync(request.Email);

            // Reject missing or inactive accounts.
            // Use the same error message to avoid revealing account existence.
            if (user == null || !user.IsActive)
            {
                throw new UnauthorizedAccessException(
                    "Invalid email or password.");
            }

            // Identity compares the submitted password with its stored hash.
            var passwordValid = await _userManager.CheckPasswordAsync(
                user, request.Password);

            if (!passwordValid)
            {
                throw new UnauthorizedAccessException(
                    "Invalid email or password.");
            }

            // Password is correct.
            // Generate a new access token and refresh-token session.
            return await CreateAuthResultAsync(user);
        }

        // =========================================================
        // 3. REFRESH ACCESS TOKEN
        // =========================================================

        public async Task<AuthResult> RefreshAsync(string refreshToken)
        {
            // Hash the refresh token received from the client.
            // The original token is never stored in our database.
            var tokenHash = HashToken(refreshToken);

            // Start a serializable transaction.
            // This helps prevent two simultaneous requests from successfully
            // rotating the same refresh token.
            await using var transaction =
                await _context.Database.BeginTransactionAsync(
                    IsolationLevel.Serializable);

            // Find the matching refresh-token record.
            // Include() also loads the user associated with this token.
            var storedToken = await _context.RefreshTokens
                .Include(token => token.User)
                .SingleOrDefaultAsync(token => token.TokenHash == tokenHash);

            // No matching token means the submitted token is invalid.
            if (storedToken == null)
            {
                throw new UnauthorizedAccessException(
                    "Invalid refresh token.");
            }

            // REUSE DETECTION:
            // If this token was already revoked, someone may be trying to
            // reuse an old refresh token after it was rotated.
            if (storedToken.RevokedAt != null)
            {
                // Find all active tokens belonging to the same login session.
                var activeTokens = await _context.RefreshTokens
                    .Where(token =>
                        token.UserId == storedToken.UserId &&
                        token.TokenFamilyId == storedToken.TokenFamilyId &&
                        token.RevokedAt == null)
                    .ToListAsync();

                // Revoke every active token in this session.
                foreach (var token in activeTokens)
                {
                    token.RevokedAt = DateTime.UtcNow;
                }

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                throw new UnauthorizedAccessException(
                    "Refresh token reuse detected. Please log in again.");
            }

            // Check whether the refresh token has expired.
            if (storedToken.ExpiresAt <= DateTime.UtcNow)
            {
                storedToken.RevokedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                throw new UnauthorizedAccessException(
                    "Refresh token has expired. Please log in again.");
            }

            // An inactive user must not be able to refresh their session.
            if (!storedToken.User.IsActive)
            {
                storedToken.RevokedAt = DateTime.UtcNow;

                await _context.SaveChangesAsync();
                await transaction.CommitAsync();

                throw new UnauthorizedAccessException(
                    "This account is inactive.");
            }

            // Generate a new random refresh token.
            var newRefreshToken = GenerateRefreshToken();

            // Hash the replacement token before saving it.
            var newRefreshTokenHash = HashToken(newRefreshToken);

            var now = DateTime.UtcNow;

            // Mark the old refresh token as revoked.
            storedToken.RevokedAt = now;

            // Record which token replaced the old token.
            storedToken.ReplacedByTokenHash = newRefreshTokenHash;

            // Create the replacement refresh-token record.
            var replacement = new RefreshToken
            {
                UserId = storedToken.UserId,

                TokenHash = newRefreshTokenHash,

                // Preserve the original session family.
                // This allows us to detect reuse across token rotations.
                TokenFamilyId = storedToken.TokenFamilyId,

                CreatedAt = now,

                // The replacement token is valid for seven days.
                ExpiresAt = now.AddDays(7)
            };

            // Add the replacement token to the database.
            _context.RefreshTokens.Add(replacement);

            // Generate a fresh JWT access token.
            var accessToken = GenerateAccessToken(
                storedToken.User, out var accessTokenExpiresAt);

            // Save the old token's revocation and the new token together.
            await _context.SaveChangesAsync();

            // Commit the transaction.
            await transaction.CommitAsync();

            // Return both tokens internally, along with user information.
            // The controller will put the tokens into HttpOnly cookies.
            return new AuthResult
            {
                AccessToken = accessToken,
                RefreshToken = newRefreshToken,

                User = CreateUserResponse(
                    storedToken.User,
                    accessTokenExpiresAt)
            };
        }

        // =========================================================
        // 4. LOGOUT / REVOKE REFRESH TOKEN
        // =========================================================

        public async Task RevokeRefreshTokenAsync(string refreshToken)
        {
            // Hash the token received from the client.
            var tokenHash = HashToken(refreshToken);

            // Find its database record.
            var storedToken = await _context.RefreshTokens
                .SingleOrDefaultAsync(token => token.TokenHash == tokenHash);

            // If no matching token exists, there is nothing to revoke.
            if (storedToken == null)
            {
                return;
            }

            // Find all active tokens from this particular login session.
            var activeTokens = await _context.RefreshTokens
                .Where(token =>
                    token.UserId == storedToken.UserId &&
                    token.TokenFamilyId == storedToken.TokenFamilyId &&
                    token.RevokedAt == null)
                .ToListAsync();

            // Revoke all active tokens belonging to this session.
            foreach (var token in activeTokens)
            {
                token.RevokedAt = DateTime.UtcNow;
            }

            // Save the changes.
            await _context.SaveChangesAsync();
        }

        // =========================================================
        // 5. CREATE AUTH RESULT
        // =========================================================

        private async Task<AuthResult> CreateAuthResultAsync(
            ApplicationUser user)
        {
            // Generate the short-lived JWT access token.
            var accessToken = GenerateAccessToken(
                user, out var accessTokenExpiresAt);

            // Generate a random refresh token.
            var refreshToken = GenerateRefreshToken();

            // Hash the refresh token before database storage.
            var refreshTokenHash = HashToken(refreshToken);

            var now = DateTime.UtcNow;

            // Create a new refresh-token session.
            var storedToken = new RefreshToken
            {
                UserId = user.Id,

                TokenHash = refreshTokenHash,

                // Every new login receives its own token family.
                // Different devices/logins therefore have separate sessions.
                TokenFamilyId = Guid.NewGuid(),

                CreatedAt = now,

                // Refresh token expires after seven days.
                ExpiresAt = now.AddDays(7)
            };

            // Save only the hashed refresh token.
            _context.RefreshTokens.Add(storedToken);

            await _context.SaveChangesAsync();

            // Return the original refresh token to the controller.
            // It will be stored in an HttpOnly cookie, not exposed in JSON.
            return new AuthResult
            {
                AccessToken = accessToken,
                RefreshToken = refreshToken,

                User = CreateUserResponse(user, accessTokenExpiresAt)
            };
        }

        // =========================================================
        // 6. GENERATE JWT ACCESS TOKEN
        // =========================================================

        private string GenerateAccessToken(
            ApplicationUser user,
            out DateTime expiresAt)
        {
            // Read JWT signing key from User Secrets/configuration.
            var jwtKey = _configuration["Jwt:Key"]
                ?? throw new InvalidOperationException("JWT Key is missing.");

            var jwtIssuer = _configuration["Jwt:Issuer"]
                ?? throw new InvalidOperationException("JWT Issuer is missing.");

            var jwtAudience = _configuration["Jwt:Audience"]
                ?? throw new InvalidOperationException("JWT Audience is missing.");

            // Decode the Base64 signing key.
            var key = new SymmetricSecurityKey(
                Convert.FromBase64String(jwtKey));

            // Define the cryptographic signing algorithm.
            var credentials = new SigningCredentials(
                key,
                SecurityAlgorithms.HmacSha256);

            // Access tokens are valid for ten minutes.
            expiresAt = DateTime.UtcNow.AddMinutes(10);

            // Claims represent information about the authenticated user.
            var claims = new[]
            {
                new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),

                new Claim(ClaimTypes.Name, user.FullName),

                new Claim(ClaimTypes.Email, user.Email!),

                // JTI is a unique identifier for this particular JWT.
                new Claim(
                    JwtRegisteredClaimNames.Jti,
                    Guid.NewGuid().ToString())
            };

            // Create the JWT with issuer, audience, claims and expiry.
            var token = new JwtSecurityToken(
                issuer: jwtIssuer,
                audience: jwtAudience,
                claims: claims,
                expires: expiresAt,
                signingCredentials: credentials);

            // Serialize the JWT into its compact string representation.
            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        // =========================================================
        // 7. GENERATE RANDOM REFRESH TOKEN
        // =========================================================

        private static string GenerateRefreshToken()
        {
            // Generate 64 cryptographically secure random bytes.
            var randomBytes = RandomNumberGenerator.GetBytes(64);

            // Convert bytes into a URL-safe string.
            // This original token is sent to the client in an HttpOnly cookie.
            return Convert.ToBase64String(randomBytes)
                .Replace("+", "-")
                .Replace("/", "_")
                .TrimEnd('=');
        }

        // =========================================================
        // 8. HASH REFRESH TOKEN
        // =========================================================

        private static string HashToken(string token)
        {
            // Convert the token string into bytes.
            var tokenBytes = Encoding.UTF8.GetBytes(token);

            // Generate a SHA-256 hash.
            var hashBytes = SHA256.HashData(tokenBytes);

            // Convert the hash into a 64-character hexadecimal string.
            return Convert.ToHexString(hashBytes);
        }

        // =========================================================
        // 9. CREATE USER RESPONSE DTO
        // =========================================================

        private static AuthResponseDTO CreateUserResponse(
            ApplicationUser user,
            DateTime expiresAt)
        {
            // Return basic user information.
            // Do not include access or refresh tokens in this DTO.
            return new AuthResponseDTO
            {
                ExpiresAt = expiresAt,
                UserId = user.Id,
                FullName = user.FullName,
                Email = user.Email!
            };
        }
    }
}
