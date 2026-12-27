export interface MaintenanceRequestHistory {
    id: number
    previousStatus: string
    newStatus: string
    notes: string
    changedAt: string
    changedByName: string
}

export interface MaintenanceRequest {
    id: number
    unitId: number
    unitNumber: string
    propertyName: string
    title: string
    description: string
    category: string
    priority: string
    status: string
    createdAt: string
    reportedByName: string
    history: MaintenanceRequestHistory[]
    attachments: MaintenanceAttachment[]
}

export interface CreateMaintenanceRequest {
    unitId: number
    title: string
    description: string
}

export interface AssignMaintenanceDetails {
    category: string
    priority: string
}

export interface MaintenanceAttachment {
    id: number
    fileUrl: string
    fileType: string
    uploadedAt: string
    uploadedByName: string
}