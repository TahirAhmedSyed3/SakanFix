
using API.Authorization;
using API.Constants;
using API.Data;
using API.Models;
using API.Services.Auth;
using API.Services.FileStorage;
using API.Services.MaintenanceAttachments;
using API.Services.MaintenanceRequests;
using API.Services.Organizations;
using API.Services.Properties;
using API.Services.Quotations;
using API.Services.TechnicianSpecialization;
using API.Services.TechnicianSpecializations;
using API.Services.Tenants;
using API.Services.Units;
using API.Services.WorkOrderAttachments;
using API.Services.WorkOrders;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// Read JWT configuration from User Secrets.
var jwtKey = builder.Configuration["Jwt:Key"]
    ?? throw new InvalidOperationException("JWT Key is missing.");

var jwtIssuer = builder.Configuration["Jwt:Issuer"]
    ?? throw new InvalidOperationException("JWT Issuer is missing.");

var jwtAudience = builder.Configuration["Jwt:Audience"]
    ?? throw new InvalidOperationException("JWT Audience is missing.");

// Decode our Base64 signing key.
var signingKey = new SymmetricSecurityKey(
    Convert.FromBase64String(jwtKey)
);

// Configure JWT authentication.
builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme =
            JwtBearerDefaults.AuthenticationScheme;

        options.DefaultChallengeScheme =
            JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,

            ValidateAudience = true,
            ValidAudience = jwtAudience,

            ValidateIssuerSigningKey = true,
            IssuerSigningKey = signingKey,

            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };

        // Read the access token from the browser cookie.
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                var authorizationHeader =
                    context.Request.Headers.Authorization.ToString();

                if (string.IsNullOrEmpty(authorizationHeader) &&
                    context.Request.Cookies.TryGetValue(
                        "sakanfix_access", out var accessToken))
                {
                    context.Token = accessToken;
                }

                return Task.CompletedTask;
            }
        };
    });

// Register services required by ASP.NET Core Identity.
builder.Services.AddSingleton<TimeProvider>(TimeProvider.System);
builder.Services.AddDataProtection();

// Configure SQL Server and Entity Framework Core.
builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection")
    )
);

// Configure ASP.NET Core Identity.
builder.Services
    .AddIdentityCore<ApplicationUser>(options =>
    {
        options.User.RequireUniqueEmail = true;

        options.Password.RequiredLength = 8;
        options.Password.RequireDigit = true;
        options.Password.RequireUppercase = true;
        options.Password.RequireLowercase = true;
        options.Password.RequireNonAlphanumeric = false;
    })
    .AddRoles<IdentityRole<int>>()
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddSignInManager()
    .AddDefaultTokenProviders();

// Register application services.
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IOrganizationService, OrganizationService>();

// Register services required for organization authorization.
builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentOrganization, CurrentOrganization>();

// Register our custom authorization handler.
builder.Services.AddScoped<IAuthorizationHandler, OrganizationRoleHandler>();

// Register property service.
builder.Services.AddScoped<IPropertyService, PropertyService>();

builder.Services.AddScoped<IUnitService, UnitService>();

// Register tenant management service.
builder.Services.AddScoped<
    ITenantManagementService,
    TenantManagementService>();

// Register the maintenance request service.
// Scoped means a new service instance is created for each HTTP request.
builder.Services.AddScoped<
    IMaintenanceRequestService,
    MaintenanceRequestService>();

// Handles saving and deleting uploaded files.
builder.Services.AddScoped<IFileStorageService, LocalFileStorageService>();

// Handles maintenance photo uploads and attachment metadata.
builder.Services.AddScoped<
    IMaintenanceAttachmentService,
    MaintenanceAttachmentService>();

builder.Services.AddScoped<IWorkOrderService, WorkOrderService>();

builder.Services.AddScoped<IWorkOrderAttachmentService, WorkOrderAttachmentService>();

builder.Services.AddScoped<IQuotationService, QuotationService>();

// Register technician specialization management service.
builder.Services.AddScoped<
    ITechnicianSpecializationService,
    TechnicianSpecializationService>();

// Configure authorization policies.
builder.Services.AddAuthorization(options =>
{
    // Only Owners can access.
    options.AddPolicy("RequireOwner", policy =>
        policy.Requirements.Add(
            new OrganizationRoleRequirement(OrganizationRoles.Owner)));

    // Only Managers can access.
    options.AddPolicy("RequireManager", policy =>
        policy.Requirements.Add(
            new OrganizationRoleRequirement(OrganizationRoles.Manager)));

    // Only Tenants can access.
    options.AddPolicy("RequireTenant", policy =>
        policy.Requirements.Add(
            new OrganizationRoleRequirement(OrganizationRoles.Tenant)));

    // Only Technicians can access.
    options.AddPolicy("RequireTechnician", policy =>
        policy.Requirements.Add(
            new OrganizationRoleRequirement(OrganizationRoles.Technician)));

    // Either Owners OR Managers can access.
    options.AddPolicy("RequireOwnerOrManager", policy =>
        policy.Requirements.Add(
            new OrganizationRoleRequirement(
                OrganizationRoles.Owner,
                OrganizationRoles.Manager)));
});

// Register controllers.
builder.Services.AddControllers();

// Configure Swagger.
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    // Add X-Organization-Id as a global Swagger header.
    options.AddSecurityDefinition("OrganizationId", new OpenApiSecurityScheme
    {
        Name = "X-Organization-Id",
        Type = SecuritySchemeType.ApiKey,
        In = ParameterLocation.Header,
        Description = "Enter your organization ID."
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "OrganizationId"
                }
            },
            Array.Empty<string>()
        }
    });
});

// Configure CORS for the React frontend.
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy
            .WithOrigins("http://localhost:5173")
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseCors("Frontend");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
