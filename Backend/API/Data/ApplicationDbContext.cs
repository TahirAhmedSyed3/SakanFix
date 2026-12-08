
using API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace API.Data
{
    public class ApplicationDbContext : IdentityDbContext<ApplicationUser, IdentityRole<int>, int>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        // Database tables
        public DbSet<Organization> Organizations => Set<Organization>();

        public DbSet<OrganizationMember> OrganizationMembers => Set<OrganizationMember>();

        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();
        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            // One user can belong to an organization only once.
            builder.Entity<OrganizationMember>()
                .HasIndex(member => new
                {
                    member.OrganizationId,
                    member.UserId
                })
                .IsUnique();

            // Organization -> OrganizationMembers (One-to-Many)
            builder.Entity<OrganizationMember>()
                .HasOne(member => member.Organization)
                .WithMany(organization => organization.Members)
                .HasForeignKey(member => member.OrganizationId)
                .OnDelete(DeleteBehavior.Restrict);

            // ApplicationUser -> OrganizationMembers (One-to-Many)
            builder.Entity<OrganizationMember>()
                .HasOne(member => member.User)
                .WithMany(user => user.OrganizationMembers)
                .HasForeignKey(member => member.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            // Organization name is required and limited to 200 characters.
            builder.Entity<Organization>()
                .Property(organization => organization.Name)
                .HasMaxLength(200)
                .IsRequired();

            // Organization member role is required and limited to 50 characters.
            builder.Entity<OrganizationMember>()
                .Property(member => member.Role)
                .HasMaxLength(50)
                .IsRequired();

            // RefreshToken configuration
            builder.Entity<RefreshToken>()
                .HasOne(refreshToken => refreshToken.User)
                .WithMany()
                .HasForeignKey(refreshToken => refreshToken.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            // Each refresh token hash must be unique.
            builder.Entity<RefreshToken>()
                .HasIndex(refreshToken => refreshToken.TokenHash)
                .IsUnique();

            // SHA-256 hash stored as a 64-character hexadecimal string.
            builder.Entity<RefreshToken>()
                .Property(refreshToken => refreshToken.TokenHash)
                .HasMaxLength(64)
                .IsRequired();

            builder.Entity<RefreshToken>()
                .Property(refreshToken => refreshToken.ReplacedByTokenHash)
                .HasMaxLength(64);
        }
    }
}
