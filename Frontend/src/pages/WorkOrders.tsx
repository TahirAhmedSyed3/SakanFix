
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
    ClipboardList,
    AlertCircle,
    RefreshCw,
    MapPin,
    CalendarDays,
    UserRound,
} from 'lucide-react'

import workOrderService from '../services/workOrderService'
import type { WorkOrderListItem } from '../services/workOrderService'
import useOrganizationStore from '../store/organizationStore'

function WorkOrders() {
    const navigate = useNavigate()

    // Read the currently selected organization.
    const selectedOrganization = useOrganizationStore(
        (state) => state.selectedOrganization
    )

    const organizationId = selectedOrganization?.id

    // The list endpoint returns lightweight WorkOrderListItem objects.
    const [workOrders, setWorkOrders] = useState<WorkOrderListItem[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')

    // Prevent older requests from overwriting newer results.
    const requestIdRef = useRef(0)

    const normalizeStatus = (status: string) =>
        (status ?? '').toLowerCase().replace(/\s/g, '')

    // Load Work Orders for the selected organization.
    const loadWorkOrders = useCallback(async () => {
        if (!organizationId) {
            setWorkOrders([])
            setIsLoading(false)
            setError('Please select an organization to view work orders.')
            return
        }

        const requestId = ++requestIdRef.current

        try {
            setIsLoading(true)
            setError('')

            const data = await workOrderService.getAll()

            // Ignore results from outdated requests.
            if (requestId !== requestIdRef.current) return

            setWorkOrders(data ?? [])
        } catch (err) {
            console.error('Failed to load work orders:', err)

            if (requestId !== requestIdRef.current) return

            setError('Unable to load work orders. Please try again.')
        } finally {
            if (requestId === requestIdRef.current) {
                setIsLoading(false)
            }
        }
    }, [organizationId])

    // Reload whenever the selected organization changes.
    useEffect(() => {
        void loadWorkOrders()

        return () => {
            // Invalidate requests still running when leaving the page.
            requestIdRef.current += 1
        }
    }, [loadWorkOrders])

    // Format dates using Saudi Arabia's locale.
    const formatDate = (date: string) => {
        const parsedDate = new Date(date)

        if (Number.isNaN(parsedDate.getTime())) {
            return 'N/A'
        }

        return parsedDate.toLocaleDateString('en-SA', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        })
    }

    // Display a different style for each Work Order status.
    const getStatusStyle = (status: string) => {
        switch (normalizeStatus(status)) {
            case 'completed':
                return 'bg-green-100 text-green-700'
            case 'inprogress':
                return 'bg-blue-100 text-blue-700'
            case 'accepted':
                return 'bg-indigo-100 text-indigo-700'
            case 'assigned':
                return 'bg-yellow-100 text-yellow-700'
            case 'cancelled':
                return 'bg-red-100 text-red-700'
            default:
                return 'bg-gray-100 text-gray-700'
        }
    }

    // Display a different style for each priority.
    const getPriorityStyle = (priority: string) => {
        switch ((priority ?? '').toLowerCase()) {
            case 'urgent':
                return 'bg-red-100 text-red-700'
            case 'high':
                return 'bg-orange-100 text-orange-700'
            case 'medium':
                return 'bg-yellow-100 text-yellow-700'
            default:
                return 'bg-green-100 text-green-700'
        }
    }

    // Calculate summary statistics.
    const completedCount = workOrders.filter(
        (item) => normalizeStatus(item.status) === 'completed'
    ).length

    const activeCount = workOrders.filter(
        (item) =>
            ['assigned', 'accepted', 'inprogress'].includes(
                normalizeStatus(item.status)
            )
    ).length

    return (
        <div className="space-y-7">
            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-sm font-medium text-teal-600">
                        Maintenance Management
                    </p>

                    <h1 className="mt-1 text-2xl font-bold text-gray-900">
                        Work Orders
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Track assigned jobs, technician progress and completed work.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => void loadWorkOrders()}
                    disabled={isLoading}
                    className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={isLoading ? 'animate-spin' : ''}
                    />
                    Refresh
                </button>
            </div>

            {/* Error message */}
            {error && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <div className="flex items-center gap-2">
                        <AlertCircle size={18} />
                        {error}
                    </div>

                    {organizationId && (
                        <button
                            type="button"
                            onClick={() => void loadWorkOrders()}
                            className="shrink-0 font-semibold underline"
                        >
                            Retry
                        </button>
                    )}
                </div>
            )}

            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                            Total Work Orders
                        </p>
                        <ClipboardList size={20} className="text-teal-600" />
                    </div>

                    <p className="mt-3 text-3xl font-bold text-gray-900">
                        {workOrders.length}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                            Active Jobs
                        </p>
                        <AlertCircle size={20} className="text-blue-600" />
                    </div>

                    <p className="mt-3 text-3xl font-bold text-gray-900">
                        {activeCount}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                            Completed Jobs
                        </p>
                        <ClipboardList size={20} className="text-green-600" />
                    </div>

                    <p className="mt-3 text-3xl font-bold text-gray-900">
                        {completedCount}
                    </p>
                </div>
            </div>

            {/* Work Orders list */}
            <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-100 px-6 py-5">
                    <h2 className="font-semibold text-gray-900">
                        All Work Orders
                    </h2>

                    <p className="mt-1 text-sm text-gray-500">
                        Select a work order to view its details.
                    </p>
                </div>

                {isLoading ? (
                    <div className="p-12 text-center">
                        <RefreshCw
                            size={28}
                            className="mx-auto animate-spin text-teal-600"
                        />

                        <p className="mt-3 text-sm text-gray-500">
                            Loading work orders...
                        </p>
                    </div>
                ) : error ? (
                    <div className="p-10 text-center text-sm text-gray-500">
                        Work orders could not be loaded.
                    </div>
                ) : workOrders.length === 0 ? (
                    <div className="p-12 text-center">
                        <ClipboardList
                            size={35}
                            className="mx-auto text-gray-300"
                        />

                        <p className="mt-3 font-medium text-gray-700">
                            No work orders found
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                            Work orders assigned to you will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-100">
                        {workOrders.map((workOrder) => (
                            <button
                                key={workOrder.id}
                                type="button"
                                onClick={() =>
                                    navigate(`/work-orders/${workOrder.id}`)
                                }
                                className="w-full p-5 text-left transition hover:bg-gray-50 sm:px-6"
                            >
                                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                                    <div className="min-w-0 flex-1">
                                        {/* Work Order metadata */}
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-xs font-semibold text-gray-400">
                                                WO-{String(workOrder.id).padStart(4, '0')}
                                            </span>

                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getPriorityStyle(workOrder.priority)}`}
                                            >
                                                {workOrder.priority}
                                            </span>

                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusStyle(workOrder.status)}`}
                                            >
                                                {workOrder.status}
                                            </span>
                                        </div>

                                        <h3 className="mt-2 text-base font-semibold text-gray-900">
                                            {workOrder.title}
                                        </h3>

                                        <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                                            {workOrder.description}
                                        </p>

                                        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">
                                            <span className="flex items-center gap-1.5">
                                                <MapPin size={14} />
                                                {workOrder.propertyName} · Unit {workOrder.unitNumber}
                                            </span>

                                            <span className="flex items-center gap-1.5">
                                                <UserRound size={14} />
                                                {workOrder.assignedTechnicianName}
                                            </span>

                                            <span className="flex items-center gap-1.5">
                                                <CalendarDays size={14} />
                                                {formatDate(workOrder.assignedAt)}
                                            </span>
                                        </div>
                                    </div>

                                    <span className="shrink-0 text-sm font-semibold text-teal-700">
                                        View Details →
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </section>
        </div>
    )
}

export default WorkOrders
