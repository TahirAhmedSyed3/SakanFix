using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Migrations
{
    /// <inheritdoc />
    public partial class AddQuotationRejectionDetails : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "RejectedAt",
                table: "Quotations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "RejectedByMemberId",
                table: "Quotations",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RejectionReason",
                table: "Quotations",
                type: "nvarchar(500)",
                maxLength: 500,
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Quotations_RejectedByMemberId",
                table: "Quotations",
                column: "RejectedByMemberId");

            migrationBuilder.AddForeignKey(
                name: "FK_Quotations_OrganizationMembers_RejectedByMemberId",
                table: "Quotations",
                column: "RejectedByMemberId",
                principalTable: "OrganizationMembers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Quotations_OrganizationMembers_RejectedByMemberId",
                table: "Quotations");

            migrationBuilder.DropIndex(
                name: "IX_Quotations_RejectedByMemberId",
                table: "Quotations");

            migrationBuilder.DropColumn(
                name: "RejectedAt",
                table: "Quotations");

            migrationBuilder.DropColumn(
                name: "RejectedByMemberId",
                table: "Quotations");

            migrationBuilder.DropColumn(
                name: "RejectionReason",
                table: "Quotations");
        }
    }
}
