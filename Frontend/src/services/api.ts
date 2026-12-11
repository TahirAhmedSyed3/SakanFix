
import axios from 'axios'
import useOrganizationStore from '../store/organizationStore'

const api = axios.create({
  baseURL: 'https://localhost:7082/api',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Automatically attach the selected organization ID
// to every API request.
api.interceptors.request.use((config) => {
  const selectedOrganization =
    useOrganizationStore.getState().selectedOrganization

  if (selectedOrganization) {
    config.headers['X-Organization-Id'] =
      selectedOrganization.id
  }

  return config
})

export default api
