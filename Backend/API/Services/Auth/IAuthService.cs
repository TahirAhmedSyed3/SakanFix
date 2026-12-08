
using API.DTOs.Auth;
using API.Results;

namespace API.Services.Auth
{
    public interface IAuthService
    {
        // Registers a new user and generates access and refresh tokens.
        Task<AuthResult> RegisterAsync(RegisterRequestDTO request);

        // Authenticates an existing user and generates new tokens.
        Task<AuthResult> LoginAsync(LoginRequestDTO request);

        // Validates an existing refresh token and generates replacement tokens.
        Task<AuthResult> RefreshAsync(string refreshToken);

        // Revokes the refresh-token session during logout.
        Task RevokeRefreshTokenAsync(string refreshToken);
    }
}
