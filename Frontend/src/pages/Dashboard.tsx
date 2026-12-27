
import {
  Building2,
  Wrench,
  ClipboardList,
  Users,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
} from 'lucide-react'

import useAuthStore from '../store/authStore'
import useOrganizationStore from '../store/organizationStore'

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
  const user = useAuthStore((state) => state.user)

  const selectedOrganization = useOrganizationStore(
    (state) => state.selectedOrganization
  )

  const displayName = user?.fullName || 'User'

  return (
    <div>
      {/* Page Heading */}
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

          {selectedOrganization && (
            <p className="mt-2 text-sm font-medium text-slate-700">
              {selectedOrganization.name}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 shadow-sm sm:self-auto">
          <CalendarDays size={17} className="text-slate-400" />
          December 14, 2026
        </div>
      </section>

      {/* Statistics */}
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

                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ${stat.iconStyle}`}
                >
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
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${request.statusStyle}`}
                      >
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
                  <span className="text-sm text-slate-600">Pending</span>
                </div>
                <span className="font-semibold text-slate-900">5</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Wrench size={18} />
                  </div>
                  <span className="text-sm text-slate-600">In Progress</span>
                </div>
                <span className="font-semibold text-slate-900">8</span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <CheckCircle2 size={18} />
                  </div>
                  <span className="text-sm text-slate-600">Completed</span>
                </div>
                <span className="font-semibold text-slate-900">5</span>
              </div>
            </div>
          </div>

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
  )
}

export default Dashboard
