import api from "./api"



export interface QuotationItemInput {
    description: string
    quantity: number
    unitPrice: number
}

export interface QuotationItem {
    id: number
    description: string
    quantity: number
    unitPrice: number
    totalPrice: number
}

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

export interface SubmitQuotation {
    workDescription: string
    items: QuotationItemInput[]
}

const quotationService = {
    openForBidding: async (maintenanceRequestId: number): Promise<void> => {
        await api.patch(
            `/maintenance-requests/${maintenanceRequestId}/quotations/open`
        )
    },

    getForMaintenanceRequest: async (
        maintenanceRequestId: number
    ): Promise<Quotation[]> => {
        const response = await api.get<Quotation[]>(
            `/maintenance-requests/${maintenanceRequestId}/quotations`
        )

        return response.data
    },

    submit: async (
        maintenanceRequestId: number,
        request: SubmitQuotation
    ): Promise<Quotation> => {
        const response = await api.post<Quotation>(
            `/maintenance-requests/${maintenanceRequestId}/quotations`,
            request
        )

        return response.data
    },

    select: async (
        maintenanceRequestId: number,
        quotationId: number
    ): Promise<Quotation> => {
        const response = await api.patch<Quotation>(
            `/maintenance-requests/${maintenanceRequestId}/quotations/${quotationId}/select`
        )

        return response.data
    },

    rejectAll: async (
        maintenanceRequestId: number,
        reason: string
    ): Promise<void> => {
        await api.patch(
            `/maintenance-requests/${maintenanceRequestId}/quotations/reject-all`,
            { reason }
        )
    },
}

export default quotationService
