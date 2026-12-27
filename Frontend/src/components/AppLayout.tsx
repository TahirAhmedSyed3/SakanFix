
import { useState, type ChangeEvent } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Wrench,
  LayoutDashboard,
  Building2,
  ClipboardList,
  Users,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  UserRound,
  DoorOpen,
} from 'lucide-react'

import useAuthStore from '../store/authStore'
import useOrganizationStore from '../store/organizationStore'

const navigation = [
  {
    name: 'Dashboard',
    icon: LayoutDashboard,
    href: '/dashboard',
    roles: ['Owner', 'Manager', 'Tenant', 'Technician'],
    available: true,
  },
  {
    name: 'Properties',
    icon: Building2,
    href: '/properties',
    roles: ['Owner', 'Manager'],
    available: true,
  },
  {
    name: 'Units',
    icon: DoorOpen,
    href: '/units',
    roles: ['Owner', 'Manager'],
    available: true,
  },
  {
    name: 'Maintenance',
    href: '/maintenance',
    icon: Wrench,
    roles: ['Owner', 'Manager', 'Tenant', 'Technician'],
    available: true,
  },
  {
    name: 'Work Orders',
    icon: ClipboardList,
    href: '/work-orders',
    roles: ['Owner', 'Manager', 'Technician'],
    available: true,
  },
  {
    name: 'Users',
    icon: Users,
    href: '/users',
    roles: ['Owner', 'Manager'],
    available: true,
  },
]

function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()

  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  const organizations = useOrganizationStore((state) => state.organizations)
  const selectedOrganization = useOrganizationStore(
    (state) => state.selectedOrganization
  )
  const isOrganizationLoading = useOrganizationStore(
    (state) => state.isLoading
  )
  const selectOrganization = useOrganizationStore(
    (state) => state.selectOrganization
  )
  const clearOrganizations = useOrganizationStore(
    (state) => state.clearOrganizations
  )

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const userRole = selectedOrganization?.role

  // Only Owners and Managers can switch organizations.
  const canSwitchOrganization =
    userRole === 'Owner' || userRole === 'Manager'

  // Display navigation items according to the current organization role.
  const filteredNavigation = navigation.filter((item) =>
    item.roles.includes(userRole ?? '')
  )

  const displayName = user?.fullName || 'User'

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  // Identify the current page, including nested routes.
  const currentPage =
    navigation.find(
      (item) =>
        location.pathname === item.href ||
        location.pathname.startsWith(`${item.href}/`)
    )?.name ?? 'Overview'

  // Handle organization switching for Owners and Managers.
  const handleOrganizationChange = (
    event: ChangeEvent<HTMLSelectElement>
  ) => {
    const organizationId = Number(event.target.value)

    const organization = organizations.find(
      (item) => item.id === organizationId
    )

    if (organization) {
      selectOrganization(organization)
    }
  }

  const handleNavigation = (href: string) => {
    navigate(href)
    setSidebarOpen(false)
  }

  const handleLogout = async () => {
    setIsLoggingOut(true)

    try {
      await logout()
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      clearOrganizations()
      navigate('/login', { replace: true })
      setIsLoggingOut(false)
    }
  }

  // Owners and Managers receive a dropdown.
  // Tenants and Technicians receive a read-only organization name.
  const organizationSelector = (
    <div className="min-w-0">
      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
        Current Organization
      </label>

      {canSwitchOrganization ? (
        <select
          value={selectedOrganization?.id ?? ''}
          onChange={handleOrganizationChange}
          disabled={isOrganizationLoading || organizations.length === 0}
          className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-500 disabled:cursor-not-allowed disabled:bg-slate-50"
        >
          <option value="" disabled>
            {isOrganizationLoading
              ? 'Loading organizations...'
              : organizations.length === 0
                ? 'No organizations found'
                : 'Select organization'}
          </option>

          {organizations.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name} ({organization.role})
            </option>
          ))}
        </select>
      ) : (
        <div className="flex min-h-[38px] w-full min-w-0 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
          <span className="truncate">
            {isOrganizationLoading
              ? 'Loading organization...'
              : selectedOrganization?.name || 'No organization selected'}
          </span>
        </div>
      )}
    </div>
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Wrench size={20} />
          </div>

          <span className="text-xl font-bold tracking-tight text-slate-900">
            Sakan<span className="text-teal-600">Fix</span>
          </span>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          <div className="w-36 min-w-0">{organizationSelector}</div>

          <button
            type="button"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="shrink-0 rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle navigation"
          >
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      <div className="flex min-h-screen">
        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}
        >
          {/* Logo */}
          <div className="flex h-20 shrink-0 items-center justify-between border-b border-slate-100 px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
                <Wrench size={22} />
              </div>

              <span className="text-2xl font-bold tracking-tight text-slate-900">
                Sakan<span className="text-teal-600">Fix</span>
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          </div>

          {/* Sidebar Navigation */}
          <div className="flex-1 overflow-y-auto px-5 py-6">
            <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Workspace
            </p>

            <nav className="space-y-1.5">
              {filteredNavigation.map((item) => {
                const Icon = item.icon

                // Also highlight Maintenance when viewing a nested request page.
                const isActive =
                  location.pathname === item.href ||
                  location.pathname.startsWith(`${item.href}/`)

                return (
                  <button
                    key={item.name}
                    type="button"
                    disabled={!item.available}
                    onClick={() => handleNavigation(item.href)}
                    className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left text-sm font-medium transition ${isActive
                      ? 'bg-teal-50 text-teal-700'
                      : item.available
                        ? 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                        : 'cursor-not-allowed text-slate-400'
                      }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon size={19} strokeWidth={1.8} />
                      {item.name}
                    </span>

                    {!item.available && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                        Soon
                      </span>
                    )}
                  </button>
                )
              })}
            </nav>

            <div className="my-7 border-t border-slate-100" />

            <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Preferences
            </p>

            <div className="flex cursor-not-allowed items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium text-slate-500">
              <span className="flex items-center gap-3">
                <Settings size={19} strokeWidth={1.8} />
                Settings
              </span>

              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                Soon
              </span>
            </div>
          </div>

          {/* Sidebar Bottom */}
          <div className="shrink-0 border-t border-slate-100 p-5">
            <div className="mb-4 flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-700">
                {initials || <UserRound size={18} />}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {displayName}
                </p>

                <p className="truncate text-xs text-slate-500">
                  {user?.email || 'Account'}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <LogOut size={17} />
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1">
          {/* Desktop Header */}
          <header className="hidden min-h-20 items-center justify-between gap-6 border-b border-slate-200 bg-white px-8 lg:flex xl:px-10">
            <div className="min-w-0">
              <p className="text-sm text-slate-500">
                Workspace /{' '}
                <span className="font-medium text-slate-800">
                  {currentPage}
                </span>
              </p>

              <p className="mt-1 truncate text-xs text-slate-500">
                {selectedOrganization?.name || 'No organization selected'}
              </p>
            </div>

            <div className="flex items-center gap-5">
              <div className="w-64">{organizationSelector}</div>

              <button
                type="button"
                aria-label="Notifications"
                className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100"
              >
                <Bell size={20} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-teal-500 ring-2 ring-white" />
              </button>

              <div className="h-8 w-px bg-slate-200" />

              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-700">
                  {initials || <UserRound size={18} />}
                </div>

                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {displayName}
                  </p>

                  <p className="text-xs text-slate-500">
                    {selectedOrganization?.role || 'SakanFix Account'}
                  </p>
                </div>
              </div>
            </div>
          </header>

          {/* Nested Page */}
          <div className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}

export default AppLayout
