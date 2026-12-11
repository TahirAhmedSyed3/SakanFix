
import {  useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Building2,
  Wrench,
  ClipboardList,
  Users,
  Settings,
  Bell,
  LogOut,
  Menu,
  X,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  UserRound,
} from 'lucide-react'

import useAuthStore from '../store/authStore'
import useOrganizationStore from '../store/organizationStore'

const navigation = [
  {
    name: 'Dashboard',
    icon: LayoutDashboard,
    active: true,
    roles: ['Owner', 'Manager', 'Tenant', 'Technician'],
  },
  {
    name: 'Properties',
    icon: Building2,
    active: false,
    roles: ['Owner', 'Manager'],
  },
  {
    name: 'Maintenance',
    icon: Wrench,
    active: false,
    roles: ['Owner', 'Manager', 'Tenant', 'Technician'],
  },
  {
    name: 'Work Orders',
    icon: ClipboardList,
    active: false,
    roles: ['Owner', 'Manager', 'Technician'],
  },
  {
    name: 'Users',
    icon: Users,
    active: false,
    roles: ['Owner', 'Manager'],
  },
]


const stats = [
  {
    title: 'Total Properties',
    value: '24',
    change: '+2 this month',
    icon: Building2,
    iconStyle: 'bg-blue-50 text-blue-600',
  },
  {
    title: 'Maintenance Requests',
    value: '18',
    change: '5 need attention',
    icon: Wrench,
    iconStyle: 'bg-amber-50 text-amber-600',
  },
  {
    title: 'Active Work Orders',
    value: '12',
    change: '3 completed today',
    icon: ClipboardList,
    iconStyle: 'bg-violet-50 text-violet-600',
  },
  {
    title: 'Technicians',
    value: '8',
    change: '6 currently available',
    icon: Users,
    iconStyle: 'bg-emerald-50 text-emerald-600',
  },
]

const requests = [
  {
    id: '#REQ-1024',
    title: 'Air conditioning repair',
    property: 'Al Rawdah Residence',
    tenant: 'Ahmed Hassan',
    date: 'Dec 10, 2026',
    status: 'In Progress',
    statusStyle: 'bg-blue-50 text-blue-700',
  },
  {
    id: '#REQ-1023',
    title: 'Kitchen plumbing issue',
    property: 'Al Salamah Building',
    tenant: 'Omar Khalid',
    date: 'Dec 10, 2026',
    status: 'Pending',
    statusStyle: 'bg-amber-50 text-amber-700',
  },
  {
    id: '#REQ-1022',
    title: 'Electrical maintenance',
    property: 'Al Zahra Apartments',
    tenant: 'Sara Ahmed',
    date: 'Dec 9, 2026',
    status: 'Completed',
    statusStyle: 'bg-emerald-50 text-emerald-700',
  },
  {
    id: '#REQ-1021',
    title: 'Bathroom water leakage',
    property: 'Al Rawdah Residence',
    tenant: 'Mohammed Ali',
    date: 'Dec 9, 2026',
    status: 'Pending',
    statusStyle: 'bg-amber-50 text-amber-700',
  },
]

function Dashboard() {
  const navigate = useNavigate()

  // Authentication state
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)

  // Organization state
  const organizations = useOrganizationStore(
    (state) => state.organizations
  )

const selectedOrganization = useOrganizationStore(
  (state) => state.selectedOrganization
)

// Filter navigation based on the selected organization's role
const userRole = selectedOrganization?.role

const filteredNavigation = navigation.filter((item) =>
  item.roles.includes(userRole ?? '')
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

  // Local component state
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

 

  // Handle organization selection
  const handleOrganizationChange = (
    event: React.ChangeEvent<HTMLSelectElement>
  ) => {
    const organizationId = Number(event.target.value)

    const organization = organizations.find(
      (org) => org.id === organizationId
    )

    if (organization) {
      selectOrganization(organization)
    }
  }

  // Handle logout
  const handleLogout = async () => {
    try {
      setIsLoggingOut(true)
      await logout()
    } catch (error) {
      console.error('Logout failed:', error)
    } finally {
      // Clear organization data when logging out
      clearOrganizations()

      // Return to login page
      navigate('/login', { replace: true })

      setIsLoggingOut(false)
    }
  }

  // User information
  const displayName = user?.fullName || 'User'

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">

      {/* Mobile Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5 lg:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
            <Wrench size={20} />
          </div>

          <span className="text-xl font-bold tracking-tight text-slate-900">
            Sakan<span className="text-teal-600">Fix</span>
          </span>
        </div>

        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </header>

      <div className="flex min-h-screen">

        {/* Mobile Backdrop */}
        {sidebarOpen && (
          <button
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {/* Logo */}
          <div className="flex h-20 items-center justify-between border-b border-slate-100 px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
                <Wrench size={22} />
              </div>

              <span className="text-2xl font-bold tracking-tight text-slate-900">
                Sakan<span className="text-teal-600">Fix</span>
              </span>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
              aria-label="Close sidebar"
            >
              <X size={20} />
            </button>
          </div>

          {/* Navigation */}
          <div className="flex-1 overflow-y-auto px-5 py-7">
            <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Workspace
            </p>

            <nav className="space-y-1.5">
              {filteredNavigation.map((item) => {
                const Icon = item.icon

                return (
                  <div
                    key={item.name}
                    className={`flex cursor-default items-center justify-between rounded-xl px-3.5 py-3 text-sm font-medium ${
                      item.active
                        ? 'bg-teal-50 text-teal-700'
                        : 'text-slate-500'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={19} strokeWidth={1.8} />
                      {item.name}
                    </div>

                    {!item.active && (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                        Soon
                      </span>
                    )}
                  </div>
                )
              })}
            </nav>

            <div className="my-7 border-t border-slate-100" />

            <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Preferences
            </p>

            <div className="flex cursor-default items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium text-slate-500">
              <Settings size={19} strokeWidth={1.8} />
              Settings

              <span className="ml-auto rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-400">
                Soon
              </span>
            </div>
          </div>

          {/* Sidebar Bottom */}
          <div className="border-t border-slate-100 p-5">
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

          {/* Top Navigation */}
          <header className="hidden h-20 items-center justify-between border-b border-slate-200 bg-white px-8 lg:flex xl:px-10">
            <div>
              <p className="text-sm text-slate-500">
                Workspace /{' '}
                <span className="font-medium text-slate-800">
                  Overview
                </span>
              </p>
            </div>

            <div className="flex items-center gap-5">

              {/* Notifications */}
              <button
                aria-label="Notifications"
                className="relative rounded-xl p-2.5 text-slate-500 transition hover:bg-slate-100"
              >
                <Bell size={20} />

                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-teal-500 ring-2 ring-white" />
              </button>

              <div className="h-8 w-px bg-slate-200" />

              {/* Organization Selector */}
              <div>
                <select
                  value={selectedOrganization?.id ?? ''}
                  onChange={handleOrganizationChange}
                  disabled={
                    isOrganizationLoading || organizations.length === 0
                  }
                  className="max-w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-teal-500 disabled:cursor-not-allowed disabled:bg-slate-50"
                >
                  <option value="" disabled>
                    {isOrganizationLoading
                      ? 'Loading organizations...'
                      : organizations.length === 0
                        ? 'No organizations found'
                        : 'Select organization'}
                  </option>

                  {organizations.map((organization) => (
                    <option
                      key={organization.id}
                      value={organization.id}
                    >
                      {organization.name} ({organization.role})
                    </option>
                  ))}
                </select>
              </div>

              {/* User Profile */}
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-700">
                  {initials || <UserRound size={18} />}
                </div>

                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {displayName}
                  </p>

                  <p className="text-xs text-slate-500">
                    SakanFix Account
                  </p>
                </div>
              </div>

              {/* Logout */}
              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-60"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          </header>

          {/* Dashboard Content */}
          <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-10">

            {/* Welcome Section */}
            <section className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <p className="mb-2 text-sm font-medium text-teal-600">
                  Dashboard Overview
                </p>

                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Welcome back, {displayName.split(' ')[0]}!
                </h1>

                <p className="mt-2 text-sm text-slate-500 sm:text-base">
                  Here's what's happening with your properties today.
                </p>
              </div>

              <div className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm sm:self-auto">
                <CalendarDays size={17} className="text-slate-400" />
                December 10, 2026
              </div>
            </section>

            {/* Stats */}
            <section className="mb-9 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon

                return (
                  <div
                    key={stat.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-500">
                        {stat.title}
                      </p>

                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.iconStyle}`}>
                        <Icon size={20} />
                      </div>
                    </div>

                    <div className="mt-5">
                      <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                        {stat.value}
                      </h2>

                      <p className="mt-2 text-xs font-medium text-slate-500">
                        {stat.change}
                      </p>
                    </div>
                  </div>
                )
              })}
            </section>

            {/* Activity and Summary */}
            <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">

              {/* Recent Requests */}
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:col-span-2">
                <div className="flex flex-col justify-between gap-3 border-b border-slate-100 px-6 py-5 sm:flex-row sm:items-center">
                  <div>
                    <h2 className="font-semibold text-slate-900">
                      Recent Maintenance Requests
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Latest activity across your properties
                    </p>
                  </div>

                  <span className="inline-flex items-center gap-1.5 self-start rounded-lg bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-700">
                    View all <ArrowUpRight size={14} />
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] text-left">
                    <thead className="bg-slate-50">
                      <tr className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                        <th className="px-6 py-4">Request</th>
                        <th className="px-6 py-4">Property</th>
                        <th className="px-6 py-4">Date</th>
                        <th className="px-6 py-4">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100">
                      {requests.map((request) => (
                        <tr
                          key={request.id}
                          className="transition hover:bg-slate-50/70"
                        >
                          <td className="px-6 py-4">
                            <p className="text-sm font-semibold text-slate-800">
                              {request.title}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {request.id} · {request.tenant}
                            </p>
                          </td>

                          <td className="px-6 py-4 text-sm text-slate-600">
                            {request.property}
                          </td>

                          <td className="px-6 py-4 text-sm text-slate-500">
                            {request.date}
                          </td>

                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${request.statusStyle}`}>
                              {request.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="border-t border-slate-100 px-6 py-4">
                  <p className="text-xs text-slate-400">
                    Showing sample maintenance requests. Live data will be connected later.
                  </p>
                </div>
              </div>

              {/* Right Panel */}
              <div className="space-y-6">

                {/* Quick Summary */}
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="font-semibold text-slate-900">
                    Request Summary
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Current maintenance status
                  </p>

                  <div className="mt-6 space-y-5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                          <Clock3 size={18} />
                        </div>

                        <span className="text-sm text-slate-600">
                          Pending
                        </span>
                      </div>

                      <span className="font-semibold text-slate-900">
                        5
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <Wrench size={18} />
                        </div>

                        <span className="text-sm text-slate-600">
                          In Progress
                        </span>
                      </div>

                      <span className="font-semibold text-slate-900">
                        8
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                          <CheckCircle2 size={18} />
                        </div>

                        <span className="text-sm text-slate-600">
                          Completed
                        </span>
                      </div>

                      <span className="font-semibold text-slate-900">
                        5
                      </span>
                    </div>
                  </div>
                </div>

                {/* Getting Started */}
                <div className="overflow-hidden rounded-2xl bg-slate-900 p-6 text-white">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10">
                    <Building2 size={22} />
                  </div>

                  <h2 className="text-lg font-semibold">
                    Manage everything in one place
                  </h2>

                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    Keep properties, maintenance requests, and your team organized with SakanFix.
                  </p>

                  <div className="mt-5 flex items-center gap-2 text-xs font-medium text-teal-300">
                    <CheckCircle2 size={15} />
                    Your workspace is ready
                  </div>
                </div>
              </div>
            </section>

            <footer className="mt-10 border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
              © 2026 SakanFix. Property management made simpler.
            </footer>
          </div>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
