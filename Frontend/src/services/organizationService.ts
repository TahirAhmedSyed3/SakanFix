import api from './api'
import type { Organization } from '../types/organizations'


const organizationService = {
  // Get all organizations belonging to the logged-in user.
  getMyOrganizations: async (): Promise<Organization[]> => {
    const response = await api.get<Organization[]>(
      '/Organizations/my-organizations'
    )

    return response.data
  },
}

export default organizationService