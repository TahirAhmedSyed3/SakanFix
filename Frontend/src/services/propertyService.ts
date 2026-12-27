
import api from './api'

export interface Property {
    id: number
    name: string
    address: string
    city: string
    propertyType: string
    isActive: boolean
    createdAt: string
}

// Data required when creating a property
export interface CreatePropertyRequest {
    name: string
    address: string
    city: string
    propertyType: string
}

const propertyService = {
    // Get all properties for the selected organization
    getAll: async (): Promise<Property[]> => {
        const response = await api.get<Property[]>('/Properties')
        return response.data
    },

    // Create a property for the selected organization
create: async (property: CreatePropertyRequest): Promise<void> => {
    await api.post('/Properties', property)
},
}

export default propertyService
