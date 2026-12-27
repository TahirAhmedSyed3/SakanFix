
import api from './api'

export interface Unit {
    id: number
    propertyId: number
    unitNumber: string
    floor: string | number
    unitType: string
    area: number
    status: string
}

export interface CreateUnitRequest {
    propertyId: number
    unitNumber: string
    floor: string
    unitType: string
    area: number
    status: string
}

const unitService = {
    // Get all units in the selected organization.
    // This endpoint is restricted to Owners and Managers.
    getAll: async (): Promise<Unit[]> => {
        const response = await api.get<Unit[]>('/Units')
        return response.data
    },

    // Get only the units assigned to the currently logged-in tenant.
    // Used when a tenant submits a maintenance request.
    getMyAssignedUnits: async (): Promise<Unit[]> => {
        const response = await api.get<Unit[]>('/Units/my-assigned-units')
        return response.data
    },

    // Create a unit under a selected property.
    create: async (unit: CreateUnitRequest): Promise<void> => {
        await api.post('/Units', unit)
    },
}

export default unitService
