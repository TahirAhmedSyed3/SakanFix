
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace API.Migrations
{
    public partial class AddCompetitiveQuotations : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Remove the old unique index before allowing nullable WorkOrderId.
            migrationBuilder.DropIndex(
                name: "IX_Quotations_WorkOrderId",
                table: "Quotations");

            // WorkOrderId becomes nullable because quotations can exist
            // before an Owner selects a Technician.
            migrationBuilder.AlterColumn<int>(
                name: "WorkOrderId",
                table: "Quotations",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            // Add the new relationship as nullable temporarily.
            migrationBuilder.AddColumn<int>(
                name: "MaintenanceRequestId",
                table: "Quotations",
                type: "int",
                nullable: true);

            // Preserve existing quotation data by finding its Maintenance Request
            // through the Work Order it was previously attached to.
            migrationBuilder.Sql(@"
                UPDATE q
                SET q.MaintenanceRequestId = w.MaintenanceRequestId
                FROM Quotations q
                INNER JOIN WorkOrders w ON w.Id = q.WorkOrderId;

                IF EXISTS (
                    SELECT 1
                    FROM Quotations
                    WHERE MaintenanceRequestId IS NULL
                )
                BEGIN
                    THROW 50001,
                    'Could not migrate all existing quotations to their maintenance requests.',
                    1;
                END
            ");

            // Make MaintenanceRequestId required after backfilling existing records.
            migrationBuilder.AlterColumn<int>(
                name: "MaintenanceRequestId",
                table: "Quotations",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            // A Technician can submit only one quotation per request.
            migrationBuilder.CreateIndex(
                name: "IX_Quotations_MaintenanceRequestId_CreatedByMemberId",
                table: "Quotations",
                columns: new[] { "MaintenanceRequestId", "CreatedByMemberId" },
                unique: true);

            // Multiple quotations can have no WorkOrderId.
            // Only selected quotations receive a WorkOrderId.
            migrationBuilder.CreateIndex(
                name: "IX_Quotations_WorkOrderId",
                table: "Quotations",
                column: "WorkOrderId",
                unique: true,
                filter: "[WorkOrderId] IS NOT NULL");

            migrationBuilder.AddForeignKey(
                name: "FK_Quotations_MaintenanceRequests_MaintenanceRequestId",
                table: "Quotations",
                column: "MaintenanceRequestId",
                principalTable: "MaintenanceRequests",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Quotations_MaintenanceRequests_MaintenanceRequestId",
                table: "Quotations");

            migrationBuilder.DropIndex(
                name: "IX_Quotations_MaintenanceRequestId_CreatedByMemberId",
                table: "Quotations");

            migrationBuilder.DropIndex(
                name: "IX_Quotations_WorkOrderId",
                table: "Quotations");

            // Remove quotations that were never selected and therefore
            // have no WorkOrderId. This is necessary to restore the old schema.
            migrationBuilder.Sql(@"
                DELETE FROM Quotations
                WHERE WorkOrderId IS NULL;
            ");

            migrationBuilder.DropColumn(
                name: "MaintenanceRequestId",
                table: "Quotations");

            migrationBuilder.AlterColumn<int>(
                name: "WorkOrderId",
                table: "Quotations",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Quotations_WorkOrderId",
                table: "Quotations",
                column: "WorkOrderId",
                unique: true);
        }
    }
}
