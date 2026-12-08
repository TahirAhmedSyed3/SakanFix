using API.DTOs.Auth;

namespace API.Results
{
    public class AuthResult
    {
        public string AccessToken { get; set; } = string.Empty;

        public string RefreshToken { get; set; } = string.Empty;

        public AuthResponseDTO User { get; set; } = null!;
    }
}
