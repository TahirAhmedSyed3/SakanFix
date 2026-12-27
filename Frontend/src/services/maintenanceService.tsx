import api from './api'

import type {
    MaintenanceRequest,
    CreateMaintenanceRequest,
    AssignMaintenanceDetails,
    MaintenanceAttachment,
} from '../types/maintenance'

const maintenanceService = {
    // Retrieve maintenance requests visible to the current role.
    getAll: async (): Promise<MaintenanceRequest[]> => {
        const response = await api.get<MaintenanceRequest[]>(
            '/MaintenanceRequests'
        )

        return response.data
    },

    // Retrieve one maintenance request with its history and attachments.
    getById: async (id: number): Promise<MaintenanceRequest> => {
        const response = await api.get<MaintenanceRequest>(
            `/MaintenanceRequests/${id}`
        )

        return response.data
    },

    // Submit a maintenance request as a tenant.
    // Category and priority are assigned later by Owner/Manager.
    create: async (
        request: CreateMaintenanceRequest
    ): Promise<MaintenanceRequest> => {
        const response = await api.post<MaintenanceRequest>(
            '/MaintenanceRequests',
            request
        )

        return response.data
    },

    // Owner/Manager assigns the maintenance category and priority.
    assignDetails: async (
        id: number,
        request: AssignMaintenanceDetails
    ): Promise<void> => {
        await api.patch(
            `/MaintenanceRequests/${id}/details`,
            request
        )
    },

    // Upload photos attached to an existing maintenance request.
    uploadAttachments: async (
        requestId: number,
        files: File[]
    ): Promise<MaintenanceAttachment[]> => {
        const formData = new FormData()

        files.forEach((file) => {
            formData.append('files', file)
        })

        const response = await api.post<MaintenanceAttachment[]>(
            `/MaintenanceRequests/${requestId}/attachments`,
            formData,
            {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            }
        )

        return response.data
    },

    // Retrieve an uploaded image securely from the backend.
    getAttachmentImage: async (
        requestId: number,
        attachmentId: number
    ): Promise<Blob> => {
        const response = await api.get(
            `/MaintenanceRequests/${requestId}/attachments/${attachmentId}`,
            {
                responseType: 'blob',
            }
        )

        return response.data
    },
}

export default maintenanceService