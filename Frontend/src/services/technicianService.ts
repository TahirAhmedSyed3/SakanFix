
import api from './api'

export interface Technician {
    organizationMemberId: number
    fullName: string
    email: string
    specializations?: string[]
}

export const TECHNICIAN_SPECIALIZATIONS = [
    'Plumbing',
    'Electrical',
    'HVAC',
    'Appliance',
    'Structural',
    'Cleaning',
    'Other',
] as const

const technicianService = {
    // Retrieve active technicians in the selected organization.
    getAll: async (): Promise<Technician[]> => {
        const response = await api.get<Technician[]>('/Tenants/technicians')
        return response.data
    },

    // Retrieve a technician's existing specializations.
    getSpecializations: async (
        organizationMemberId: number
    ): Promise<string[]> => {
        const response = await api.get<{
            organizationMemberId: number
            specializations: string[]
        }>(`/Technicians/${organizationMemberId}/specializations`)

        return response.data.specializations
    },

    // Replace the technician's specialization list.
    updateSpecializations: async (
        organizationMemberId: number,
        specializations: string[]
    ): Promise<string[]> => {
        const response = await api.put<{
            message: string
            organizationMemberId: number
            specializations: string[]
        }>(`/Technicians/${organizationMemberId}/specializations`, {
            specializations,
        })

        return response.data.specializations
    },
}

export default technicianService
