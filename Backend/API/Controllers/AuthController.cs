
using API.DTOs.Auth;
using API.Models;
using API.Services.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;

namespace API.Controllers
{
    [ApiController]

    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        private readonly UserManager<ApplicationUser> _userManager;
        private readonly IWebHostEnvironment _environment;

        public AuthController(
            IAuthService authService,
            UserManager<ApplicationUser> userManager,
            IWebHostEnvironment environment)
        {
            _authService = authService;
            _userManager = userManager;
            _environment = environment;
        }

        // Cookie names used by the application.
        private const string AccessCookie = "sakanfix_access";
        private const string RefreshCookie = "sakanfix_refresh";

        // POST: api/auth/register
        [AllowAnonymous]
        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterRequestDTO request)
        {
            try
            {
                var result = await _authService.RegisterAsync(request);

                SetAuthCookies(result.AccessToken, result.RefreshToken);

                // Never return the tokens in the JSON response.
                return Ok(result.User);
            }
            catch (InvalidOperationException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
        }

        // POST: api/auth/login
        [AllowAnonymous]
        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginRequestDTO request)
        {
            try
            {
                var result = await _authService.LoginAsync(request);

                SetAuthCookies(result.AccessToken, result.RefreshToken);

                return Ok(result.User);
            }
            catch (UnauthorizedAccessException)
            {
                return Unauthorized(new
                {
                    message = "Invalid email or password."
                });
            }
        }

        // TEMPORARY: Development-only Technician password reset.
        [AllowAnonymous]
        [HttpPost("dev-reset-technician-password")]
        public async Task<IActionResult> ResetTechnicianPassword()
        {
            // Never allow this endpoint outside development.
            if (!_environment.IsDevelopment() ||
                (Request.Host.Host != "localhost" &&
                 Request.Host.Host != "127.0.0.1"))
            {
                return NotFound();
            }

            var user = await _userManager.FindByEmailAsync(
                "technician@sakanfix.com");

            if (user == null)
            {
                return NotFound(new { message = "Technician account not found." });
            }

            var token = await _userManager.GeneratePasswordResetTokenAsync(user);

            var result = await _userManager.ResetPasswordAsync(
                user,
                token,
                "Tech@123456");

            if (!result.Succeeded)
            {
                return BadRequest(new
                {
                    errors = result.Errors.Select(e => e.Description)
                });
            }

            return Ok(new
            {
                message = "Technician password reset successfully."
            });
        }

        // POST: api/auth/refresh
        [AllowAnonymous]
        [HttpPost("refresh")]
        public async Task<IActionResult> Refresh()
        {
            // Read the refresh token from its HttpOnly cookie.
            if (!Request.Cookies.TryGetValue(
                RefreshCookie, out var refreshToken) ||
                string.IsNullOrWhiteSpace(refreshToken))
            {
                return Unauthorized(new
                {
                    message = "Refresh token is missing."
                });
            }

            try
            {
                var result = await _authService.RefreshAsync(refreshToken);

                // Replace both cookies with the newly generated tokens.
                SetAuthCookies(result.AccessToken, result.RefreshToken);

                return Ok(result.User);
            }
            catch (UnauthorizedAccessException)
            {
                ClearAuthCookies();

                return Unauthorized(new
                {
                    message = "Session expired. Please log in again."
                });
            }
        }

        // POST: api/auth/logout
        [AllowAnonymous]
        [HttpPost("logout")]
        public async Task<IActionResult> Logout()
        {
            if (Request.Cookies.TryGetValue(
                RefreshCookie, out var refreshToken) &&
                !string.IsNullOrWhiteSpace(refreshToken))
            {
                await _authService.RevokeRefreshTokenAsync(refreshToken);
            }

            ClearAuthCookies();

            return Ok(new { message = "Logged out successfully." });
        }

        // GET: api/auth/me
        [Authorize]
        [HttpGet("me")]
        public IActionResult GetCurrentUser()
        {
            return Ok(new
            {
                UserId = User.FindFirst(
                    System.Security.Claims.ClaimTypes.NameIdentifier)?.Value,

                FullName = User.FindFirst(
                    System.Security.Claims.ClaimTypes.Name)?.Value,

                Email = User.FindFirst(
                    System.Security.Claims.ClaimTypes.Email)?.Value
            });
        }

        // Create secure cookies containing the authentication tokens.
        private void SetAuthCookies(
            string accessToken,
            string refreshToken)
        {
            var isProduction =
                HttpContext.RequestServices
                    .GetRequiredService<IWebHostEnvironment>()
                    .IsProduction();

            var cookieOptions = new CookieOptions
            {
                HttpOnly = true,
                Secure = isProduction || Request.IsHttps,
                SameSite = SameSiteMode.None,
                Path = "/api/auth"
            };

            // Access token expires after 10 minutes.
            Response.Cookies.Append(
                AccessCookie,
                accessToken,
                new CookieOptions
                {
                    HttpOnly = cookieOptions.HttpOnly,
                    Secure = cookieOptions.Secure,
                    SameSite = cookieOptions.SameSite,
                    Path = "/",
                    Expires = DateTimeOffset.UtcNow.AddMinutes(10)
                });

            // Refresh token expires after 7 days.
            Response.Cookies.Append(
                RefreshCookie,
                refreshToken,
                new CookieOptions
                {
                    HttpOnly = cookieOptions.HttpOnly,
                    Secure = cookieOptions.Secure,
                    SameSite = cookieOptions.SameSite,
                    Path = cookieOptions.Path,
                    Expires = DateTimeOffset.UtcNow.AddDays(7)
                });
        }

        // Remove both cookies from the browser.
        private void ClearAuthCookies()
        {
            Response.Cookies.Delete(AccessCookie, new CookieOptions
            {
                Path = "/",
                Secure = Request.IsHttps,
                HttpOnly = true,
                SameSite = SameSiteMode.None,
            });

            Response.Cookies.Delete(RefreshCookie, new CookieOptions
            {
                Path = "/api/auth",
                Secure = Request.IsHttps,
                HttpOnly = true,
                SameSite = SameSiteMode.None,
            });
        }
    }
}
