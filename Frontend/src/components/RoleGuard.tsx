
import { Navigate, Outlet } from 'react-router-dom'
import useOrganizationStore from '../store/organizationStore'

interface RoleGuardProps {
  allowedRoles: string[]
}

function RoleGuard({ allowedRoles }: RoleGuardProps) {
  const selectedOrganization = useOrganizationStore(
    (state) => state.selectedOrganization
  )

  const userRole = selectedOrganization?.role

  if (!userRole || !allowedRoles.includes(userRole)) {
    return <Navigate to="/dashboard" replace />
  }

  return <Outlet />
}

export default RoleGuard
