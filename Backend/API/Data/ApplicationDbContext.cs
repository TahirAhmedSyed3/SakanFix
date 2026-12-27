
using API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace API.Data
{
    public class ApplicationDbContext
        : IdentityDbContext<ApplicationUser, IdentityRole<int>, int>
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        // Existing database tables
        public DbSet<Organization> Organizations => Set<Organization>();

        public DbSet<OrganizationMember> OrganizationMembers => Set<OrganizationMember>();

        public DbSet<RefreshToken> RefreshTokens => Set<RefreshToken>();

        // Property management tables
        public DbSet<Property> Properties => Set<Property>();

        public DbSet<Unit> Units => Set<Unit>();

        // TENANT ASSIGNMENTS
        public DbSet<UnitTenant> UnitTenants => Set<UnitTenant>();

        // MAINTENANCE REQUESTS
        public DbSet<MaintenanceRequest> MaintenanceRequests => Set<MaintenanceRequest>();
        public DbSet<MaintenanceAttachment> MaintenanceAttachments => Set<MaintenanceAttachment>();
        public DbSet<MaintenanceRequestHistory> MaintenanceRequestHistories => Set<MaintenanceRequestHistory>();

        // WORK ORDERS
        public DbSet<WorkOrder> WorkOrders => Set<WorkOrder>();
        public DbSet<WorkOrderAttachment> WorkOrderAttachments => Set<WorkOrderAttachment>();
        public DbSet<WorkOrderHistory> WorkOrderHistories => Set<WorkOrderHistory>();

        // QUOTATIONS
        public DbSet<Quotation> Quotations => Set<Quotation>();
        public DbSet<QuotationItem> QuotationItems => Set<QuotationItem>();

        public DbSet<OrganizationMemberSpecialization>
    OrganizationMemberSpecializations
    => Set<OrganizationMemberSpecialization>();
        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            // ORGANIZATION MEMBERS

            builder.Entity<OrganizationMember>()
                .HasIndex(member => new
                {
                    member.OrganizationId,
                    member.UserId
                })
                .IsUnique();

            builder.Entity<OrganizationMember>()
                .HasOne(member => member.Organization)
                .WithMany(organization => organization.Members)
                .HasForeignKey(member => member.OrganizationId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<OrganizationMember>()
                .HasOne(member => member.User)
                .WithMany(user => user.OrganizationMembers)
                .HasForeignKey(member => member.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<Organization>()
                .Property(organization => organization.Name)
                .HasMaxLength(200)
                .IsRequired();

            builder.Entity<OrganizationMember>()
                .Property(member => member.Role)
                .HasMaxLength(50)
                .IsRequired();

            // REFRESH TOKENS

            builder.Entity<RefreshToken>()
                .HasOne(refreshToken => refreshToken.User)
                .WithMany()
                .HasForeignKey(refreshToken => refreshToken.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<RefreshToken>()
                .HasIndex(refreshToken => refreshToken.TokenHash)
                .IsUnique();

            builder.Entity<RefreshToken>()
                .Property(refreshToken => refreshToken.TokenHash)
                .HasMaxLength(64)
                .IsRequired();

            builder.Entity<RefreshToken>()
                .Property(refreshToken => refreshToken.ReplacedByTokenHash)
                .HasMaxLength(64);

            // ORGANIZATION -> PROPERTIES (ONE-TO-MANY)

            builder.Entity<Property>()
                .HasOne(property => property.Organization)
                .WithMany(organization => organization.Properties)
                .HasForeignKey(property => property.OrganizationId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<Property>()
                .Property(property => property.Name)
                .HasMaxLength(200)
                .IsRequired();

            builder.Entity<Property>()
                .Property(property => property.Address)
                .HasMaxLength(300)
                .IsRequired();

            builder.Entity<Property>()
                .Property(property => property.City)
                .HasMaxLength(100)
                .IsRequired();

            builder.Entity<Property>()
                .Property(property => property.PropertyType)
                .HasMaxLength(50)
                .IsRequired();

            // PROPERTY -> UNITS (ONE-TO-MANY)

            builder.Entity<Unit>()
                .HasOne(unit => unit.Property)
                .WithMany(property => property.Units)
                .HasForeignKey(unit => unit.PropertyId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<Unit>()
                .Property(unit => unit.UnitNumber)
                .HasMaxLength(50)
                .IsRequired();

            builder.Entity<Unit>()
                .Property(unit => unit.Floor)
                .HasMaxLength(20)
                .IsRequired();

            builder.Entity<Unit>()
                .Property(unit => unit.UnitType)
                .HasMaxLength(50)
                .IsRequired();

            builder.Entity<Unit>()
                .Property(unit => unit.Status)
                .HasMaxLength(30)
                .IsRequired();

            builder.Entity<Unit>()
                .Property(unit => unit.Area)
                .HasPrecision(10, 2);

            // A unit number must be unique within its property.
            builder.Entity<Unit>()
                .HasIndex(unit => new
                {
                    unit.PropertyId,
                    unit.UnitNumber
                })
                .IsUnique();


            // ==========================================
            // UNIT -> TENANTS
            // ==========================================

            builder.Entity<UnitTenant>()
                .HasOne(assignment => assignment.Unit)
                .WithMany()
                .HasForeignKey(assignment => assignment.UnitId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<UnitTenant>()
                .HasOne(assignment => assignment.OrganizationMember)
                .WithMany()
                .HasForeignKey(assignment => assignment.OrganizationMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            // Prevent duplicate active tenant assignments.
            builder.Entity<UnitTenant>()
                .HasIndex(assignment => new
                {
                    assignment.UnitId,
                    assignment.OrganizationMemberId
                })
                .IsUnique()
                .HasFilter("[IsActive] = 1");


            // ==========================================
            // MAINTENANCE REQUESTS
            // ==========================================

            builder.Entity<MaintenanceRequest>()
                .HasOne(request => request.Unit)
                .WithMany()
                .HasForeignKey(request => request.UnitId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<MaintenanceRequest>()
                .HasOne(request => request.ReportedByMember)
                .WithMany()
                .HasForeignKey(request => request.ReportedByMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<MaintenanceRequest>()
                .Property(request => request.Title)
                .HasMaxLength(200)
                .IsRequired();

            builder.Entity<MaintenanceRequest>()
                .Property(request => request.Description)
                .HasMaxLength(2000)
                .IsRequired();

            builder.Entity<MaintenanceRequest>()
                .Property(request => request.Category)
                .HasMaxLength(50)
                .IsRequired();

            builder.Entity<MaintenanceRequest>()
                .Property(request => request.Priority)
                .HasMaxLength(20)
                .IsRequired();

            builder.Entity<MaintenanceRequest>()
                .Property(request => request.Status)
                .HasMaxLength(30)
                .IsRequired();


            // ==========================================
            // MAINTENANCE ATTACHMENTS
            // ==========================================

            builder.Entity<MaintenanceAttachment>()
                .HasOne(attachment => attachment.MaintenanceRequest)
                .WithMany(request => request.Attachments)
                .HasForeignKey(attachment => attachment.MaintenanceRequestId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<MaintenanceAttachment>()
                .HasOne(attachment => attachment.UploadedByMember)
                .WithMany()
                .HasForeignKey(attachment => attachment.UploadedByMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<MaintenanceAttachment>()
                .Property(attachment => attachment.FileUrl)
                .HasMaxLength(500)
                .IsRequired();

            builder.Entity<MaintenanceAttachment>()
                .Property(attachment => attachment.FileType)
                .HasMaxLength(100)
                .IsRequired();


            // ==========================================
            // MAINTENANCE REQUEST HISTORY
            // ==========================================

            builder.Entity<MaintenanceRequestHistory>()
                .HasOne(history => history.MaintenanceRequest)
                .WithMany(request => request.History)
                .HasForeignKey(history => history.MaintenanceRequestId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<MaintenanceRequestHistory>()
                .HasOne(history => history.ChangedByMember)
                .WithMany()
                .HasForeignKey(history => history.ChangedByMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<MaintenanceRequestHistory>()
                .Property(history => history.PreviousStatus)
                .HasMaxLength(30)
                .IsRequired();

            builder.Entity<MaintenanceRequestHistory>()
                .Property(history => history.NewStatus)
                .HasMaxLength(30)
                .IsRequired();

            builder.Entity<MaintenanceRequestHistory>()
                .Property(history => history.Notes)
                .HasMaxLength(1000);


            // ==========================================
            // WORK ORDERS
            // ==========================================

            builder.Entity<WorkOrder>()
                .HasOne(workOrder => workOrder.MaintenanceRequest)
                .WithOne(request => request.WorkOrder)
                .HasForeignKey<WorkOrder>(workOrder => workOrder.MaintenanceRequestId)
                .OnDelete(DeleteBehavior.Restrict);

            // One maintenance request can generate at most one work order.
            builder.Entity<WorkOrder>()
                .HasIndex(workOrder => workOrder.MaintenanceRequestId)
                .IsUnique();

            builder.Entity<WorkOrder>()
                .HasOne(workOrder => workOrder.AssignedTechnician)
                .WithMany()
                .HasForeignKey(workOrder => workOrder.AssignedTechnicianId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<WorkOrder>()
                .Property(workOrder => workOrder.Status)
                .HasMaxLength(30)
                .IsRequired();

            builder.Entity<WorkOrder>()
                .Property(workOrder => workOrder.ActualCost)
                .HasPrecision(12, 2);


            // ==========================================
            // WORK ORDER ATTACHMENTS
            // ==========================================

            builder.Entity<WorkOrderAttachment>()
                .HasOne(attachment => attachment.WorkOrder)
                .WithMany(workOrder => workOrder.Attachments)
                .HasForeignKey(attachment => attachment.WorkOrderId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<WorkOrderAttachment>()
                .HasOne(attachment => attachment.UploadedByMember)
                .WithMany()
                .HasForeignKey(attachment => attachment.UploadedByMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<WorkOrderAttachment>()
                .Property(attachment => attachment.FileUrl)
                .HasMaxLength(500)
                .IsRequired();

            builder.Entity<WorkOrderAttachment>()
                .Property(attachment => attachment.FileType)
                .HasMaxLength(100)
                .IsRequired();


            // ==========================================
            // WORK ORDER HISTORY
            // ==========================================

            builder.Entity<WorkOrderHistory>()
                .HasOne(history => history.WorkOrder)
                .WithMany(workOrder => workOrder.History)
                .HasForeignKey(history => history.WorkOrderId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<WorkOrderHistory>()
                .HasOne(history => history.ChangedByMember)
                .WithMany()
                .HasForeignKey(history => history.ChangedByMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            builder.Entity<WorkOrderHistory>()
                .Property(history => history.PreviousStatus)
                .HasMaxLength(30)
                .IsRequired();

            builder.Entity<WorkOrderHistory>()
                .Property(history => history.NewStatus)
                .HasMaxLength(30)
                .IsRequired();

            builder.Entity<WorkOrderHistory>()
                .Property(history => history.Notes)
                .HasMaxLength(1000);


            // ==========================================
            // QUOTATIONS
            // ==========================================


            // ==========================================
            // QUOTATIONS
            // ==========================================

            // A quotation belongs to one maintenance request.
            // A maintenance request can receive multiple quotations.
            builder.Entity<Quotation>()
                .HasOne(quotation => quotation.MaintenanceRequest)
                .WithMany(request => request.Quotations)
                .HasForeignKey(quotation => quotation.MaintenanceRequestId)
                .OnDelete(DeleteBehavior.Restrict);

            // A quotation is linked to a Work Order only after selection.
            // Each Work Order can have at most one selected quotation.
            builder.Entity<Quotation>()
                .HasOne(quotation => quotation.WorkOrder)
                .WithOne(workOrder => workOrder.Quotation)
                .HasForeignKey<Quotation>(quotation => quotation.WorkOrderId)
                .OnDelete(DeleteBehavior.Restrict);

            // Allow multiple unselected quotations with a null WorkOrderId,
            // but prevent multiple quotations from linking to the same Work Order.
            builder.Entity<Quotation>()
                .HasIndex(quotation => quotation.WorkOrderId)
                .IsUnique()
                .HasFilter("[WorkOrderId] IS NOT NULL");

            // A technician can submit only one quotation per maintenance request.
            builder.Entity<Quotation>()
                .HasIndex(quotation => new
                {
                    quotation.MaintenanceRequestId,
                    quotation.CreatedByMemberId
                })
                .IsUnique();

            // Technician who submitted the quotation.
            builder.Entity<Quotation>()
                .HasOne(quotation => quotation.CreatedByMember)
                .WithMany()
                .HasForeignKey(quotation => quotation.CreatedByMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            // Owner or Manager who approved the quotation.
            builder.Entity<Quotation>()
                .HasOne(quotation => quotation.ApprovedByMember)
                .WithMany()
                .HasForeignKey(quotation => quotation.ApprovedByMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            // Owner or Manager who rejected the quotation.
            builder.Entity<Quotation>()
                .HasOne(quotation => quotation.RejectedByMember)
                .WithMany()
                .HasForeignKey(quotation => quotation.RejectedByMemberId)
                .OnDelete(DeleteBehavior.Restrict);

            // Configure quotation fields.
            builder.Entity<Quotation>()
                .Property(quotation => quotation.RejectionReason)
                .HasMaxLength(500);

            builder.Entity<Quotation>()
                .Property(quotation => quotation.TotalAmount)
                .HasPrecision(12, 2);

            builder.Entity<Quotation>()
                .Property(quotation => quotation.WorkDescription)
                .HasMaxLength(1000)
                .IsRequired();

            builder.Entity<Quotation>()
                .Property(quotation => quotation.Status)
                .HasMaxLength(30)
                .IsRequired();


            // ==========================================
            // QUOTATION ITEMS
            // ==========================================

            builder.Entity<QuotationItem>()
                .HasOne(item => item.Quotation)
                .WithMany(quotation => quotation.Items)
                .HasForeignKey(item => item.QuotationId)
                .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<QuotationItem>()
                .Property(item => item.Description)
                .HasMaxLength(300)
                .IsRequired();

            builder.Entity<QuotationItem>()
                .Property(item => item.Quantity)
                .HasPrecision(10, 2);

            builder.Entity<QuotationItem>()
                .Property(item => item.UnitPrice)
                .HasPrecision(12, 2);

            builder.Entity<QuotationItem>()
                .Property(item => item.TotalPrice)
                .HasPrecision(12, 2);

            // ==========================================
            // TECHNICIAN SPECIALIZATIONS
            // ==========================================

            builder.Entity<OrganizationMemberSpecialization>()
     .HasOne(specialization => specialization.OrganizationMember)
     .WithMany(member => member.Specializations)
     .HasForeignKey(specialization => specialization.OrganizationMemberId)
     .OnDelete(DeleteBehavior.Cascade);

            builder.Entity<OrganizationMemberSpecialization>()
                .Property(specialization => specialization.Specialization)
                .HasMaxLength(50)
                .IsRequired();

            // Prevent duplicate specializations for the same technician.
            builder.Entity<OrganizationMemberSpecialization>()
                .HasIndex(specialization => new
                {
                    specialization.OrganizationMemberId,
                    specialization.Specialization
                })
                .IsUnique();



        }
    }
}
