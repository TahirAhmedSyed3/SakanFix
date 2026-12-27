
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    Plus,
    RefreshCw,
    Search,
    Wrench,
    X,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import maintenanceService from '../services/maintenanceService'
import unitService, { type Unit } from '../services/unitService'
import useOrganizationStore from '../store/organizationStore'

import type {
    MaintenanceRequest,
    CreateMaintenanceRequest,
} from '../types/maintenance'

function Maintenance() {
    const navigate = useNavigate()

    // Read the selected organization and role from the organization store.
    const selectedOrganization = useOrganizationStore(
        (state) => state.selectedOrganization
    )

    const organizationId = selectedOrganization?.id
    const role = selectedOrganization?.role

    // Page data.
    const [requests, setRequests] = useState<MaintenanceRequest[]>([])
    const [units, setUnits] = useState<Unit[]>([])

    // Loading and error states.
    const [isLoading, setIsLoading] = useState(true)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    // Tenant-selected photos.
    const [selectedFiles, setSelectedFiles] = useState<File[]>([])

    // Search and filtering.
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilter, setStatusFilter] = useState('All')

    // Form visibility.
    const [showForm, setShowForm] = useState(false)

    // Tenant request form.
    const [formData, setFormData] = useState<CreateMaintenanceRequest>({
        unitId: 0,
        title: '',
        description: '',
    })

    // Load data whenever the organization or role changes.
    useEffect(() => {
        let isActive = true

        const loadPageData = async () => {
            // Reset the page while the organization is being resolved.
            if (!organizationId || !role) {
                setRequests([])
                setUnits([])
                setIsLoading(false)
                return
            }

            setIsLoading(true)
            setError('')

            try {
                // Load maintenance requests independently of tenant units.
                const requestData = await maintenanceService.getAll()

                if (!isActive) return

                setRequests(requestData ?? [])

                // Only tenants require assigned units for the request form.
                if (role === 'Tenant') {
                    try {
                        const assignedUnits =
                            await unitService.getMyAssignedUnits()

                        if (!isActive) return

                        setUnits(assignedUnits ?? [])

                        setFormData((previous) => ({
                            ...previous,
                            unitId: assignedUnits?.[0]?.id ?? 0,
                        }))
                    } catch (unitError) {
                        console.error(
                            'Failed to load assigned units:',
                            unitError
                        )

                        if (!isActive) return

                        setUnits([])
                        setError(
                            'Maintenance requests loaded, but assigned units could not be loaded.'
                        )
                    }
                } else {
                    setUnits([])
                }
            } catch (requestError) {
                console.error(
                    'Failed to load maintenance requests:',
                    requestError
                )

                if (!isActive) return

                setRequests([])
                setError(
                    'Unable to load maintenance requests. Please try again.'
                )
            } finally {
                if (isActive) {
                    setIsLoading(false)
                }
            }
        }

        void loadPageData()

        // Prevent outdated requests from updating the page.
        return () => {
            isActive = false
        }
    }, [organizationId, role])

    // Manual refresh.
    const loadData = async () => {
        if (!organizationId || !role) {
            setError('Please wait for your organization to load.')
            return
        }

        try {
            setIsLoading(true)
            setError('')

            const requestData = await maintenanceService.getAll()
            setRequests(requestData ?? [])

            if (role === 'Tenant') {
                const assignedUnits =
                    await unitService.getMyAssignedUnits()

                setUnits(assignedUnits ?? [])
            }
        } catch (refreshError) {
            console.error(
                'Failed to refresh maintenance data:',
                refreshError
            )

            setError(
                'Unable to refresh maintenance requests. Please try again.'
            )
        } finally {
            setIsLoading(false)
        }
    }

    // Submit a new maintenance request and its selected photos.
    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()

        if (!formData.unitId) {
            setError('Please select a unit.')
            return
        }

        if (formData.title.trim().length < 5) {
            setError('Issue title must contain at least 5 characters.')
            return
        }

        if (formData.description.trim().length < 10) {
            setError('Description must contain at least 10 characters.')
            return
        }

        try {
            setIsSubmitting(true)
            setError('')
            setSuccess('')

            // Create the maintenance request.
            const newRequest = await maintenanceService.create({
                unitId: formData.unitId,
                title: formData.title.trim(),
                description: formData.description.trim(),
            })

            setRequests((previous) => [newRequest, ...previous])

            let photosUploaded = true

            // Upload photos separately after the request is created.
            if (selectedFiles.length > 0) {
                try {
                    await maintenanceService.uploadAttachments(
                        newRequest.id,
                        selectedFiles
                    )
                } catch (uploadError) {
                    console.error(
                        'Request created, but photo upload failed:',
                        uploadError
                    )

                    photosUploaded = false
                }
            }

            // Reset the form.
            setFormData({
                unitId: units[0]?.id ?? 0,
                title: '',
                description: '',
            })

            setSelectedFiles([])
            setShowForm(false)

            setSuccess(
                photosUploaded
                    ? 'Maintenance request submitted successfully.'
                    : 'Request submitted, but photo upload failed. You can upload photos from the request details page.'
            )

            // Refresh the request list.
            await loadData()
        } catch (submitError) {
            console.error(
                'Failed to submit maintenance request:',
                submitError
            )

            setError(
                'Unable to submit your request. Please try again.'
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    // Filter requests using the search text and selected status.
    const filteredRequests = useMemo(() => {
        return requests.filter((request) => {
            const search = searchTerm.toLowerCase()

            const matchesSearch =
                request.title.toLowerCase().includes(search) ||
                request.propertyName.toLowerCase().includes(search) ||
                request.unitNumber.toLowerCase().includes(search) ||
                (request.category ?? '').toLowerCase().includes(search)

            const matchesStatus =
                statusFilter === 'All' ||
                request.status.toLowerCase().replace(/\s/g, '') ===
                statusFilter.toLowerCase().replace(/\s/g, '')

            return matchesSearch && matchesStatus
        })
    }, [requests, searchTerm, statusFilter])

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

    // Display a different style for each priority.
    const getPriorityStyle = (priority: string) => {
        switch ((priority ?? '').toLowerCase()) {
            case 'urgent':
                return 'bg-red-100 text-red-700'
            case 'high':
                return 'bg-orange-100 text-orange-700'
            case 'medium':
                return 'bg-yellow-100 text-yellow-700'
            case 'low':
                return 'bg-green-100 text-green-700'
            default:
                return 'bg-gray-100 text-gray-600'
        }
    }

    // Display a different style for each request status.
    const getStatusStyle = (status: string) => {
        switch ((status ?? '').toLowerCase().replace(/\s/g, '')) {
            case 'completed':
                return 'bg-green-100 text-green-700'
            case 'inprogress':
                return 'bg-blue-100 text-blue-700'
            case 'rejected':
                return 'bg-red-100 text-red-700'
            case 'assigned':
                return 'bg-indigo-100 text-indigo-700'
            default:
                return 'bg-yellow-100 text-yellow-700'
        }
    }

    // Show a friendly label before classification.
    const getCategoryLabel = (category: string) => {
        if (!category || category === 'Uncategorized') {
            return 'Awaiting classification'
        }

        return category
    }

    const getPriorityLabel = (priority: string) => {
        if (!priority || priority === 'Unassigned') {
            return 'Unassigned'
        }

        return priority
    }

    // Calculate summary statistics.
    const totalRequests = requests.length

    const submittedRequests = requests.filter(
        (request) => request.status === 'Submitted'
    ).length

    const inProgressRequests = requests.filter(
        (request) =>
            request.status.replace(/\s/g, '') === 'InProgress'
    ).length

    const completedRequests = requests.filter(
        (request) => request.status === 'Completed'
    ).length

    return (
        <div className="space-y-6">
            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">
                        Maintenance
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage and track property maintenance requests.
                    </p>
                </div>

                {role === 'Tenant' && (
                    <button
                        onClick={() => {
                            setError('')
                            setSuccess('')
                            setShowForm(true)
                        }}
                        className="flex items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700"
                    >
                        <Plus size={18} />
                        New Request
                    </button>
                )}
            </div>

            {/* Error message */}
            {error && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle size={18} />
                    {error}

                    <button
                        onClick={() => setError('')}
                        className="ml-auto"
                    >
                        <X size={18} />
                    </button>
                </div>
            )}

            {/* Success message */}
            {success && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                    {success}
                </div>
            )}

            {/* Summary cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">
                            Total Requests
                        </p>
                        <Wrench className="text-teal-600" size={20} />
                    </div>

                    <p className="mt-3 text-2xl font-bold text-gray-900">
                        {totalRequests}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Submitted</p>
                        <Clock className="text-yellow-600" size={20} />
                    </div>

                    <p className="mt-3 text-2xl font-bold text-gray-900">
                        {submittedRequests}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">In Progress</p>
                        <RefreshCw className="text-blue-600" size={20} />
                    </div>

                    <p className="mt-3 text-2xl font-bold text-gray-900">
                        {inProgressRequests}
                    </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-white p-5">
                    <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">Completed</p>
                        <CheckCircle2 className="text-green-600" size={20} />
                    </div>

                    <p className="mt-3 text-2xl font-bold text-gray-900">
                        {completedRequests}
                    </p>
                </div>
            </div>

            {/* Search and filters */}
            <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />

                    <input
                        type="text"
                        placeholder="Search requests..."
                        value={searchTerm}
                        onChange={(event) =>
                            setSearchTerm(event.target.value)
                        }
                        className="w-full rounded-lg border border-gray-300 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                    />
                </div>

                <select
                    value={statusFilter}
                    onChange={(event) =>
                        setStatusFilter(event.target.value)
                    }
                    className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm outline-none focus:border-teal-500"
                >
                    <option value="All">All Statuses</option>
                    <option value="Submitted">Submitted</option>
                    <option value="InProgress">In Progress</option>
                    <option value="Assigned">Assigned</option>
                    <option value="Completed">Completed</option>
                    <option value="Rejected">Rejected</option>
                </select>

                <button
                    onClick={loadData}
                    disabled={isLoading}
                    className="flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {/* Maintenance requests table */}
            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
                <div className="border-b border-gray-200 px-5 py-4">
                    <h2 className="font-semibold text-gray-900">
                        Maintenance Requests
                    </h2>
                </div>

                {isLoading ? (
                    <div className="p-10 text-center text-sm text-gray-500">
                        Loading maintenance requests...
                    </div>
                ) : filteredRequests.length === 0 ? (
                    <div className="p-10 text-center">
                        <Wrench
                            className="mx-auto text-gray-300"
                            size={36}
                        />

                        <p className="mt-3 font-medium text-gray-700">
                            No maintenance requests found
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                            Requests will appear here when available.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                                <tr>
                                    <th className="px-5 py-3">Request</th>
                                    <th className="px-5 py-3">
                                        Property / Unit
                                    </th>
                                    <th className="px-5 py-3">Priority</th>
                                    <th className="px-5 py-3">Status</th>
                                    <th className="px-5 py-3">Date</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-gray-100">
                                {filteredRequests.map((request) => (
                                    <tr
                                        key={request.id}
                                        onClick={() =>
                                            navigate(
                                                `/maintenance/${request.id}`
                                            )
                                        }
                                        className="cursor-pointer hover:bg-teal-50/50"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-medium text-gray-900">
                                                {request.title}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500">
                                                {getCategoryLabel(
                                                    request.category
                                                )}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="text-gray-800">
                                                {request.propertyName}
                                            </p>

                                            <p className="mt-1 text-xs text-gray-500">
                                                Unit {request.unitNumber}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${getPriorityStyle(
                                                    request.priority
                                                )}`}
                                            >
                                                {getPriorityLabel(
                                                    request.priority
                                                )}
                                            </span>
                                        </td>

                                        <td className="px-5 py-4">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-xs font-medium ${getStatusStyle(
                                                    request.status
                                                )}`}
                                            >
                                                {request.status}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-5 py-4 text-gray-500">
                                            {formatDate(request.createdAt)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* New maintenance request form */}
            {showForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
                    <div className="my-auto w-full max-w-xl rounded-xl bg-white shadow-xl">
                        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">
                                    Submit Maintenance Request
                                </h2>

                                <p className="mt-1 text-sm text-gray-500">
                                    Describe the issue with your unit.
                                </p>
                            </div>

                            <button
                                type="button"
                                disabled={isSubmitting}
                                onClick={() => {
                                    setShowForm(false)
                                    setSelectedFiles([])
                                    setError('')
                                }}
                                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSubmit}
                            className="space-y-4 p-6"
                        >
                            {/* Tenant selects an assigned unit. */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Unit
                                </label>

                                <select
                                    required
                                    disabled={
                                        isSubmitting || units.length === 0
                                    }
                                    value={formData.unitId}
                                    onChange={(event) =>
                                        setFormData({
                                            ...formData,
                                            unitId: Number(
                                                event.target.value
                                            ),
                                        })
                                    }
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-teal-500 disabled:bg-gray-100"
                                >
                                    <option value={0} disabled>
                                        Select your unit
                                    </option>

                                    {units.map((unit) => (
                                        <option
                                            key={unit.id}
                                            value={unit.id}
                                        >
                                            Unit {unit.unitNumber}
                                        </option>
                                    ))}
                                </select>

                                {units.length === 0 && (
                                    <p className="mt-1.5 text-xs text-red-600">
                                        No assigned unit is available for
                                        your account.
                                    </p>
                                )}
                            </div>

                            {/* Request title. */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Issue Title
                                </label>

                                <input
                                    required
                                    minLength={5}
                                    maxLength={200}
                                    disabled={isSubmitting}
                                    value={formData.title}
                                    onChange={(event) =>
                                        setFormData({
                                            ...formData,
                                            title: event.target.value,
                                        })
                                    }
                                    placeholder="e.g. Air conditioner not cooling"
                                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-teal-500 disabled:bg-gray-100"
                                />
                            </div>

                            {/* Detailed issue description. */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Description
                                </label>

                                <textarea
                                    required
                                    minLength={10}
                                    maxLength={2000}
                                    rows={4}
                                    disabled={isSubmitting}
                                    value={formData.description}
                                    onChange={(event) =>
                                        setFormData({
                                            ...formData,
                                            description: event.target.value,
                                        })
                                    }
                                    placeholder="Explain the maintenance issue..."
                                    className="w-full resize-none rounded-lg border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-teal-500 disabled:bg-gray-100"
                                />
                            </div>

                            {/* Optional problem photos. */}
                            <div>
                                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                                    Attach Photos (Optional)
                                </label>

                                <p className="mb-2 text-xs text-gray-500">
                                    Upload photos showing the maintenance
                                    problem. Maximum 5 photos, 5 MB each.
                                </p>

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    multiple
                                    disabled={isSubmitting}
                                    onChange={(event) => {
                                        const files = Array.from(
                                            event.target.files ?? []
                                        )

                                        if (files.length > 5) {
                                            setError(
                                                'You can upload a maximum of 5 photos.'
                                            )
                                            event.target.value = ''
                                            return
                                        }

                                        const invalidFile = files.find(
                                            (file) =>
                                                ![
                                                    'image/jpeg',
                                                    'image/png',
                                                    'image/webp',
                                                ].includes(file.type) ||
                                                file.size >
                                                5 * 1024 * 1024
                                        )

                                        if (invalidFile) {
                                            setError(
                                                'Only JPEG, PNG or WebP photos up to 5 MB each are allowed.'
                                            )
                                            event.target.value = ''
                                            return
                                        }

                                        setError('')
                                        setSelectedFiles(files)
                                    }}
                                    className="block w-full rounded-lg border border-gray-300 p-2.5 text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-teal-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-teal-700 hover:file:bg-teal-100"
                                />

                                {/* Display selected photo names. */}
                                {selectedFiles.length > 0 && (
                                    <div className="mt-3 space-y-2">
                                        <p className="text-sm font-medium text-gray-700">
                                            Selected Photos (
                                            {selectedFiles.length}/5)
                                        </p>

                                        {selectedFiles.map((file, index) => (
                                            <div
                                                key={`${file.name}-${index}`}
                                                className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2 text-sm"
                                            >
                                                <span className="truncate text-gray-600">
                                                    {file.name}
                                                </span>

                                                <button
                                                    type="button"
                                                    disabled={isSubmitting}
                                                    onClick={() =>
                                                        setSelectedFiles(
                                                            (previous) =>
                                                                previous.filter(
                                                                    (_, i) =>
                                                                        i !==
                                                                        index
                                                                )
                                                        )
                                                    }
                                                    className="ml-3 text-red-500 hover:text-red-700"
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Form actions. */}
                            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                                <button
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={() => {
                                        setShowForm(false)
                                        setSelectedFiles([])
                                        setError('')
                                    }}
                                    className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={
                                        isSubmitting || units.length === 0
                                    }
                                    className="rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isSubmitting
                                        ? 'Submitting...'
                                        : 'Submit Request'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Maintenance
