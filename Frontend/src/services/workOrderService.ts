
import api from './api'

// =========================================================
// QUOTATION TYPES
// =========================================================

// Individual item included in a technician's quotation.
export interface QuotationItem {
    id: number
    description: string
    quantity: number
    unitPrice: number
    totalPrice: number
}

// Quotation associated with a Work Order.
export interface Quotation {
    id: number
    maintenanceRequestId: number
    workOrderId: number | null
    createdByMemberId: number
    totalAmount: number
    workDescription: string
    status: string
    createdByName: string
    createdAt: string
    approvedByName: string | null
    approvedAt: string | null
    rejectedByName: string | null
    rejectedAt: string | null
    rejectionReason: string | null
    items: QuotationItem[]
}

// =========================================================
// WORK ORDER LIST TYPE
// =========================================================

// Lightweight data returned by GET /WorkOrders.
// Contains only the fields required by the Work Orders list page.
export interface WorkOrderListItem {
    id: number
    maintenanceRequestId: number
    title: string
    description: string
    category: string
    priority: string
    unitId: number
    unitNumber: string
    propertyName: string
    assignedTechnicianId: number
    assignedTechnicianName: string
    status: string
    assignedAt: string
    completedAt: string | null
    actualCost: number | null
}

// =========================================================
// WORK ORDER DETAIL TYPES
// =========================================================

// Complete Work Order returned by GET /WorkOrders/{id}.
export interface WorkOrder extends WorkOrderListItem {
    quotation: Quotation | null
    history: WorkOrderHistory[]
    attachments: WorkOrderAttachment[]
}

// Status-change history entry.
export interface WorkOrderHistory {
    id: number
    previousStatus: string
    newStatus: string
    notes: string | null
    changedAt: string
    changedByName: string
}

// Uploaded Work Order attachment.
export interface WorkOrderAttachment {
    id: number
    fileType: string
    uploadedAt: string
    uploadedByName: string
}

// =========================================================
// REQUEST TYPES
// =========================================================

// Request used when updating a Work Order status.
export interface UpdateWorkOrderStatus {
    status: string
    notes?: string
}

// =========================================================
// WORK ORDER SERVICE
// =========================================================

const workOrderService = {

    // -----------------------------------------------------
    // GET ALL WORK ORDERS
    // -----------------------------------------------------
    // Returns lightweight summaries for the list page.
    // Does not load quotation items, history or attachments.
    getAll: async (): Promise<WorkOrderListItem[]> => {
        const response = await api.get<WorkOrderListItem[]>('/WorkOrders')
        return response.data
    },

    // -----------------------------------------------------
    // GET ONE WORK ORDER
    // -----------------------------------------------------
    // Returns complete details, including quotation,
    // history and attachments.
    getById: async (id: number): Promise<WorkOrder> => {
        const response = await api.get<WorkOrder>(`/WorkOrders/${id}`)
        return response.data
    },

    // -----------------------------------------------------
    // UPDATE WORK ORDER STATUS
    // -----------------------------------------------------
    updateStatus: async (
        id: number,
        request: UpdateWorkOrderStatus
    ): Promise<WorkOrder> => {
        const response = await api.patch<WorkOrder>(
            `/WorkOrders/${id}/status`,
            request
        )

        return response.data
    },

    // -----------------------------------------------------
    // UPLOAD COMPLETION PHOTOS
    // -----------------------------------------------------
    uploadAttachments: async (
        workOrderId: number,
        files: File[]
    ): Promise<WorkOrderAttachment[]> => {
        const formData = new FormData()

        // Append every selected image using the backend field name.
        files.forEach((file) => {
            formData.append('files', file)
        })

        const response = await api.post<WorkOrderAttachment[]>(
            `/WorkOrders/${workOrderId}/attachments`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            }
        )

        return response.data
    },

    // -----------------------------------------------------
    // GET ATTACHMENT IMAGE
    // -----------------------------------------------------
    // Retrieves an uploaded image as a Blob.
    getAttachmentImage: async (
        workOrderId: number,
        attachmentId: number
    ): Promise<Blob> => {
        const response = await api.get(
            `/WorkOrders/${workOrderId}/attachments/${attachmentId}`,
            {
                responseType: 'blob',
            }
        )

        return response.data
    },

    // -----------------------------------------------------
    // CREATE WORK ORDER
    // -----------------------------------------------------
    create: async (request: {
        maintenanceRequestId: number
        assignedTechnicianId: number
    }): Promise<WorkOrder> => {
        const response = await api.post<WorkOrder>(
            '/WorkOrders',
            request
        )

        return response.data
    },
}

export default workOrderService
