
import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'

import useAuthStore from '../store/authStore'
import useOrganizationStore from '../store/organizationStore'

interface ProtectedRouteProps {
    allowedRoles?: string[]
}

function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
    const [hasStartedLoading, setHasStartedLoading] = useState(false)

    const isAuthenticated = useAuthStore(
        (state) => state.isAuthenticated
    )

    const isAuthLoading = useAuthStore(
        (state) => state.isLoading
    )

    const selectedOrganization = useOrganizationStore(
        (state) => state.selectedOrganization
    )

    const isOrganizationLoading = useOrganizationStore(
        (state) => state.isLoading
    )

    const error = useOrganizationStore(
        (state) => state.error
    )

    const fetchOrganizations = useOrganizationStore(
        (state) => state.fetchOrganizations
    )

    // Load organizations after authentication succeeds.
    useEffect(() => {
        if (isAuthenticated) {
            setHasStartedLoading(true)

            fetchOrganizations().catch(() => {
                // The error is stored in organizationStore.
            })
        }
    }, [isAuthenticated, fetchOrganizations])

    // Wait for authentication.
    if (isAuthLoading) {
        return <div>Checking authentication...</div>
    }

    // Redirect users who are not logged in.
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />
    }

    // Wait until organization loading starts and finishes.
    if (!hasStartedLoading || isOrganizationLoading) {
        return <div>Loading your organizations...</div>
    }

    // Show an error if organization loading failed.
    if (error) {
        return <div>{error} Please refresh the page and try again.</div>
    }

    // Check whether the user's role is allowed.
    if (
        allowedRoles &&
        !allowedRoles.includes(selectedOrganization?.role ?? '')
    ) {
        return <Navigate to="/dashboard" replace />
    }

    return <Outlet />
}

export default ProtectedRoute
