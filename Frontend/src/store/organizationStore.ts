
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import organizationService from '../services/organizationService'
import type { Organization } from '../types/organizations'

interface OrganizationState {
    organizations: Organization[]
    selectedOrganization: Organization | null
    isLoading: boolean
    error: string | null

    fetchOrganizations: () => Promise<void>
    selectOrganization: (organization: Organization) => void
    clearOrganizations: () => void
}

const useOrganizationStore = create<OrganizationState>()(
    persist(
        (set) => ({
            organizations: [],
            selectedOrganization: null,
            isLoading: false,
            error: null,

            fetchOrganizations: async () => {
                set({ isLoading: true, error: null })

                try {
                    const organizations =
                        await organizationService.getMyOrganizations()

                    const currentSelectedOrganization =
                        useOrganizationStore.getState().selectedOrganization

                    const validSelectedOrganization = organizations.find(
                        (organization) =>
                            organization.id === currentSelectedOrganization?.id
                    )

                    set({
                        organizations,
                        selectedOrganization:
                            validSelectedOrganization ?? organizations[0] ?? null,
                        isLoading: false,
                        error: null,
                    })
                } catch (error) {
                    set({
                        isLoading: false,
                        error: 'Failed to load your organizations.',
                    })

                    throw error
                }
            },

            selectOrganization: (organization) => {
                set({ selectedOrganization: organization })
            },

            clearOrganizations: () => {
                set({
                    organizations: [],
                    selectedOrganization: null,
                    isLoading: false,
                    error: null,
                })
            },
        }),
        {
            name: 'sakanfix-organization-storage',
            partialize: (state) => ({
                selectedOrganization: state.selectedOrganization,
            }),
        }
    )
)

export default useOrganizationStore
