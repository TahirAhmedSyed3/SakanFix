
namespace API.Models
{
    public class WorkOrderAttachment
    {
        public int Id { get; set; }

        public int WorkOrderId { get; set; }
        public WorkOrder WorkOrder { get; set; } = null!;

        public int UploadedByMemberId { get; set; }
        public OrganizationMember UploadedByMember { get; set; } = null!;

        public string FileUrl { get; set; } = string.Empty;

        public string FileType { get; set; } = string.Empty;

        public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    }
}
