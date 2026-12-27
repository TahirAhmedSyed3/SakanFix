import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
    ArrowLeft,
    CalendarDays,
    Clock,
    MapPin,
    UserRound,
    Wrench,
    AlertCircle,
    Upload,
    ImageIcon,
    UserPlus,
    ClipboardCheck,
} from 'lucide-react'

import maintenanceService from '../services/maintenanceService'
import technicianService from '../services/technicianService'
import workOrderService from '../services/workOrderService'
import useOrganizationStore from '../store/organizationStore'

import type { MaintenanceRequest } from '../types/maintenance'
import type { Technician } from '../services/technicianService'

import QuotationPanel from '../components/maintenance/QuotationalPanel'

const CATEGORIES = [
    'Plumbing',
    'Electrical',
    'HVAC',
    'Appliance',
    'Structural',
    'Cleaning',
    'Other',
]

const PRIORITIES = ['Low', 'Medium', 'High', 'Urgent']

function MaintenanceDetails() {
    const { id } = useParams()
    const navigate = useNavigate()

    // Get the selected organization and current user's role.
    const selectedOrganization = useOrganizationStore(
        (state) => state.selectedOrganization
    )

    const userRole = selectedOrganization?.role

    // Determine which roles can manage maintenance requests.
    const canManageRequest =
        userRole === 'Owner' || userRole === 'Manager'

    // Only Tenants can upload original maintenance request photos.
    const canUploadRequestPhotos = userRole === 'Tenant'

    const [request, setRequest] = useState<MaintenanceRequest | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')

    // Classification state controlled by Owner/Manager.
    const [category, setCategory] = useState('')
    const [priority, setPriority] = useState('')

    // Technician assignment state.
    const [technicians, setTechnicians] = useState<Technician[]>([])
    const [selectedTechnicianId, setSelectedTechnicianId] = useState('')
    const [isLoadingTechnicians, setIsLoadingTechnicians] = useState(false)

    // Request management feedback and loading state.
    const [isSavingDetails, setIsSavingDetails] = useState(false)
    const [isAssigning, setIsAssigning] = useState(false)
    const [managementError, setManagementError] = useState('')
    const [managementSuccess, setManagementSuccess] = useState('')

    // Photo upload state.
    const [selectedFiles, setSelectedFiles] = useState<File[]>([])
    const [isUploading, setIsUploading] = useState(false)
    const [uploadError, setUploadError] = useState('')
    const [uploadSuccess, setUploadSuccess] = useState('')
    const [imageUrls, setImageUrls] = useState<Record<number, string>>({})

    // Load or reload maintenance request information.
    const reloadRequest = useCallback(async () => {
        if (!id) return

        const requestId = Number(id)

        if (!Number.isInteger(requestId) || requestId <= 0) {
            throw new Error('Invalid maintenance request ID.')
        }

        const data = await maintenanceService.getById(requestId)

        setRequest(data)
        setCategory(data.category ?? '')
        setPriority(data.priority ?? '')
    }, [id])

    // Initial request loading.
    useEffect(() => {
        let isMounted = true

        const loadRequest = async () => {
            try {
                setIsLoading(true)
                setError('')

                if (!id) {
                    throw new Error('Invalid maintenance request ID.')
                }

                const requestId = Number(id)

                if (!Number.isInteger(requestId) || requestId <= 0) {
                    throw new Error('Invalid maintenance request ID.')
                }

                const data = await maintenanceService.getById(requestId)

                if (isMounted) {
                    setRequest(data)
                    setCategory(data.category ?? '')
                    setPriority(data.priority ?? '')
                }
            } catch (err) {
                console.error('Failed to load maintenance request:', err)

                if (isMounted) {
                    setError(
                        'Unable to load this maintenance request. It may not exist or you may not have permission to view it.'
                    )
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false)
                }
            }
        }

        loadRequest()

        return () => {
            isMounted = false
        }
    }, [id])

    // Load available technicians for Owner/Manager assignment.
    useEffect(() => {
        if (!canManageRequest) {
            setTechnicians([])
            return
        }

        let isMounted = true

        const loadTechnicians = async () => {
            try {
                setIsLoadingTechnicians(true)

                const data = await technicianService.getAll()

                if (isMounted) {
                    setTechnicians(data)
                }
            } catch (err) {
                console.error('Failed to load technicians:', err)

                if (isMounted) {
                    setManagementError(
                        'Unable to load technicians. Please refresh the page and try again.'
                    )
                }
            } finally {
                if (isMounted) {
                    setIsLoadingTechnicians(false)
                }
            }
        }

        loadTechnicians()

        return () => {
            isMounted = false
        }
    }, [canManageRequest])

    // Only show technicians whose specialization matches the request category.
    const matchingTechnicians = useMemo(() => {
        if (!category) return []

        return technicians.filter((technician) =>
            technician.specializations?.some(
                (specialization) =>
                    specialization.toLowerCase() === category.toLowerCase()
            )
        )
    }, [technicians, category])

    // Check whether the request has been classified.
       // Classification is ready only when saved values match the current selections.
      // Classification is ready only when saved values match current selections.
    const isClassified =
        request !== null &&
        Boolean(request.category?.trim()) &&
        request.category !== 'Uncategorized' &&
        Boolean(request.priority?.trim()) &&
        request.priority !== 'Unassigned' &&
        category.trim().toLowerCase() ===
            request.category.trim().toLowerCase() &&
        priority.trim().toLowerCase() ===
            request.priority.trim().toLowerCase()

    // Classification and direct assignment are available only while Submitted.
    const canClassify =
        canManageRequest &&
        request?.status === 'Submitted'

    // Format dates using Saudi Arabia locale.
    const formatDate = (date: string) => {
        return new Date(date).toLocaleString('en-SA', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    // Priority badge styling.
    const getPriorityStyle = (value: string) => {
        switch (value.toLowerCase()) {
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

    // Status badge styling.
    const getStatusStyle = (status: string) => {
        switch (status.toLowerCase().replace(/\s/g, '')) {
            case 'completed':
                return 'bg-green-100 text-green-700'
            case 'inprogress':
                return 'bg-blue-100 text-blue-700'
            case 'assigned':
                return 'bg-purple-100 text-purple-700'
            case 'openforbidding':
                return 'bg-teal-100 text-teal-700'
            case 'cancelled':
            case 'rejected':
                return 'bg-red-100 text-red-700'
            default:
                return 'bg-yellow-100 text-yellow-700'
        }
    }

    // Save the category and priority selected by Owner/Manager.
    const handleSaveDetails = async () => {
        if (!request || !canClassify) return

        if (!category || !priority) {
            setManagementError('Please select both a category and a priority.')
            return
        }

        setIsSavingDetails(true)
        setManagementError('')
        setManagementSuccess('')

        try {
            await maintenanceService.assignDetails(request.id, {
                category,
                priority,
            })

            await reloadRequest()

            setManagementSuccess(
                'Maintenance request classification saved successfully.'
            )
        } catch (err: any) {
            console.error('Failed to save request details:', err)
            console.error('API response:', err.response?.data)

            setManagementError(
                err.response?.data?.message ||
                err.response?.data?.title ||
                'Unable to save the request classification.'
            )
        } finally {
            setIsSavingDetails(false)
        }
    }

    // Save classification first, then create a direct Work Order.
    const handleDirectAssignment = async () => {
        if (!request || !canClassify) return

        const technicianId = Number(selectedTechnicianId)

        if (!isClassified) {
            setManagementError(
                'Please select a category and priority before assigning a technician.'
            )
            return
        }

        if (!Number.isInteger(technicianId) || technicianId <= 0) {
            setManagementError('Please select a technician.')
            return
        }

        const selectedTechnician = matchingTechnicians.find(
            (technician) =>
                technician.organizationMemberId === technicianId
        )

        if (!selectedTechnician) {
            setManagementError(
                'The selected technician does not have the required specialization.'
            )
            return
        }

        setIsAssigning(true)
        setManagementError('')
        setManagementSuccess('')

        try {
            // Persist category and priority before creating the Work Order.
            await maintenanceService.assignDetails(request.id, {
                category,
                priority,
            })

            // Create a separate Work Order assigned to the selected technician.
            await workOrderService.create({
                maintenanceRequestId: request.id,
                assignedTechnicianId: technicianId,
            })

            setSelectedTechnicianId('')

            await reloadRequest()

            setManagementSuccess(
                `Work Order successfully assigned to ${selectedTechnician.fullName}.`
            )
        } catch (err: any) {
            console.error('Direct technician assignment failed:', err)
            console.error('API response:', err.response?.data)

            setManagementError(
                err.response?.data?.message ||
                err.response?.data?.title ||
                'Unable to assign the technician. Please verify the request and try again.'
            )
        } finally {
            setIsAssigning(false)
        }
    }

    // Upload selected photos. Only Tenants can perform this action.
    const handleUpload = async () => {
        if (
            !canUploadRequestPhotos ||
            !request ||
            selectedFiles.length === 0
        ) return

        setIsUploading(true)
        setUploadError('')
        setUploadSuccess('')

        try {
            await maintenanceService.uploadAttachments(
                request.id,
                selectedFiles
            )

            await reloadRequest()

            setSelectedFiles([])
            setUploadSuccess('Photos uploaded successfully.')
        } catch (err: any) {
            console.error('Photo upload failed:', err)
            console.error('API response:', err.response?.data)

            setUploadError(
                err.response?.data?.message ||
                err.response?.data?.title ||
                'Unable to upload photos. Check your permissions and file requirements.'
            )
        } finally {
            setIsUploading(false)
        }
    }

    // Load uploaded images securely using the authenticated API.
    useEffect(() => {
        if (!request || !request.attachments?.length) {
            setImageUrls({})
            return
        }

        let isCancelled = false
        const temporaryUrls: string[] = []

        const loadImages = async () => {
            const results = await Promise.all(
                request.attachments.map(async (attachment) => {
                    try {
                        const blob = await maintenanceService.getAttachmentImage(
                            request.id,
                            attachment.id
                        )

                        if (isCancelled) return null

                        const imageUrl = URL.createObjectURL(blob)
                        temporaryUrls.push(imageUrl)

                        return [attachment.id, imageUrl] as const
                    } catch (err) {
                        console.error(
                            `Failed to load attachment ${attachment.id}:`,
                            err
                        )

                        return null
                    }
                })
            )

            if (!isCancelled) {
                const urls: Record<number, string> = {}

                results.forEach((result) => {
                    if (result) {
                        const [attachmentId, imageUrl] = result
                        urls[attachmentId] = imageUrl
                    }
                })

                setImageUrls(urls)
            }
        }

        loadImages()

        return () => {
            isCancelled = true

            temporaryUrls.forEach((url) => {
                URL.revokeObjectURL(url)
            })
        }
    }, [request])

    if (isLoading) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center text-gray-500">
                Loading maintenance request...
            </div>
        )
    }

    if (error || !request) {
        return (
            <div className="space-y-4">
                <button
                    onClick={() => navigate('/maintenance')}
                    className="flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800"
                >
                    <ArrowLeft size={18} />
                    Back to Maintenance
                </button>

                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
                    <AlertCircle className="mb-2" size={24} />
                    {error || 'Maintenance request not found.'}
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-6">

            {/* Back navigation */}
            <button
                onClick={() => navigate('/maintenance')}
                className="flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800"
            >
                <ArrowLeft size={18} />
                Back to Maintenance
            </button>

            {/* Request heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                    <p className="text-sm font-medium text-gray-500">
                        Maintenance Request #{request.id}
                    </p>

                    <h1 className="mt-1 text-2xl font-bold text-gray-900">
                        {request.title}
                    </h1>

                    <p className="mt-2 text-sm text-gray-500">
                        Submitted on {formatDate(request.createdAt)}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2">
                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getPriorityStyle(request.priority)}`}>
                        {request.priority} Priority
                    </span>

                    <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(request.status)}`}>
                        {request.status}
                    </span>
                </div>
            </div>

            {/* Main information */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">

                <div className="space-y-6 lg:col-span-2">

                    {/* Issue description */}
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <div className="mb-4 flex items-center gap-2">
                            <Wrench size={19} className="text-teal-600" />
                            <h2 className="font-semibold text-gray-900">
                                Issue Description
                            </h2>
                        </div>

                        <p className="whitespace-pre-wrap text-sm leading-7 text-gray-600">
                            {request.description}
                        </p>

                        <div className="mt-5 grid grid-cols-1 gap-4 border-t border-gray-100 pt-4 sm:grid-cols-2">
                            <div>
                                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                    Category
                                </p>
                                <p className="mt-1 text-sm font-medium text-gray-800">
                                    {request.category || 'Uncategorized'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                                    Priority
                                </p>
                                <p className="mt-1 text-sm font-medium text-gray-800">
                                    {request.priority || 'Unassigned'}
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Owner/Manager classification and direct assignment */}
                    {canManageRequest && (
                        <section className="rounded-xl border border-gray-200 bg-white p-6">
                            <div className="mb-5 flex items-center gap-2">
                                <ClipboardCheck size={19} className="text-teal-600" />
                                <h2 className="font-semibold text-gray-900">
                                    Request Classification & Assignment
                                </h2>
                            </div>

                            {canClassify ? (
                                <div className="space-y-5">
                                    <p className="text-sm leading-6 text-gray-600">
                                        Review the tenant's request, assign its category and priority, then choose whether to assign a technician directly or open the request for quotations.
                                    </p>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="request-category"
                                                className="mb-2 block text-sm font-medium text-gray-700"
                                            >
                                                Category
                                            </label>

                                            <select
                                                id="request-category"
                                                value={category}
                                                onChange={(event) => {
                                                    setCategory(event.target.value)
                                                    setSelectedTechnicianId('')
                                                    setManagementError('')
                                                }}
                                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                                            >
                                                <option value="">
                                                    Select category
                                                </option>

                                                {CATEGORIES.map((item) => (
                                                    <option key={item} value={item}>
                                                        {item}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div>
                                            <label
                                                htmlFor="request-priority"
                                                className="mb-2 block text-sm font-medium text-gray-700"
                                            >
                                                Priority
                                            </label>

                                            <select
                                                id="request-priority"
                                                value={priority}
                                                onChange={(event) =>
                                                    setPriority(event.target.value)
                                                }
                                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                                            >
                                                <option value="">
                                                    Select priority
                                                </option>

                                                {PRIORITIES.map((item) => (
                                                    <option key={item} value={item}>
                                                        {item}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleSaveDetails}
                                        disabled={
                                            isSavingDetails ||
                                            isAssigning ||
                                            !category ||
                                            !priority
                                        }
                                        className="rounded-lg border border-teal-600 px-4 py-2.5 text-sm font-medium text-teal-700 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {isSavingDetails
                                            ? 'Saving...'
                                            : 'Save Classification'}
                                    </button>

                                    <div className="border-t border-gray-100 pt-5">
                                        <div className="mb-4 flex items-center gap-2">
                                            <UserPlus size={18} className="text-teal-600" />
                                            <h3 className="font-semibold text-gray-900">
                                                Direct Technician Assignment
                                            </h3>
                                        </div>

                                        <p className="mb-4 text-sm leading-6 text-gray-600">
                                            Only technicians with a specialization matching the selected category are available.
                                        </p>

                                        <label
                                            htmlFor="assigned-technician"
                                            className="mb-2 block text-sm font-medium text-gray-700"
                                        >
                                            Select Technician
                                        </label>

                                        <select
                                            id="assigned-technician"
                                            value={selectedTechnicianId}
                                            onChange={(event) =>
                                                setSelectedTechnicianId(event.target.value)
                                            }
                                            disabled={
                                                !isClassified ||
                                                isLoadingTechnicians ||
                                                isAssigning
                                            }
                                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100 disabled:cursor-not-allowed disabled:bg-gray-50"
                                        >
                                            <option value="">
                                                {!isClassified
                                                    ? 'Select category and priority first'
                                                    : isLoadingTechnicians
                                                        ? 'Loading technicians...'
                                                        : 'Select a technician'}
                                            </option>

                                            {matchingTechnicians.map((technician) => (
                                                <option
                                                    key={technician.organizationMemberId}
                                                    value={technician.organizationMemberId}
                                                >
                                                    {technician.fullName}
                                                </option>
                                            ))}
                                        </select>

                                        {isClassified &&
                                            !isLoadingTechnicians &&
                                            matchingTechnicians.length === 0 && (
                                                <p className="mt-2 text-sm text-amber-700">
                                                    No active technician currently has the {category} specialization. You can use the quotation workflow instead.
                                                </p>
                                            )}

                                        {selectedTechnicianId && (
                                            <p className="mt-2 text-xs text-gray-500">
                                                The selected technician will receive a new Work Order.
                                            </p>
                                        )}

                                        <button
                                            type="button"
                                            onClick={handleDirectAssignment}
                                            disabled={
                                                !isClassified ||
                                                !selectedTechnicianId ||
                                                isAssigning ||
                                                isSavingDetails
                                            }
                                            className="mt-4 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {isAssigning
                                                ? 'Assigning Technician...'
                                                : 'Create Work Order & Assign'}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm leading-6 text-gray-600">
                                    {request.status === 'Open for Bidding'
                                        ? 'This request is open for technician quotations. You can review and select a quotation below.'
                                        : 'This request has already moved beyond the initial classification and assignment stage.'}
                                </p>
                            )}

                            {managementError && (
                                <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                                    {managementError}
                                </div>
                            )}

                            {managementSuccess && (
                                <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                                    {managementSuccess}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Existing competitive quotation and bidding workflow */}
                    <QuotationPanel
                        maintenanceRequestId={request.id}
                        userRole={userRole ?? ''}
                        requestStatus={request.status}
                        onRequestUpdated={reloadRequest}
                    />

                    {/* Request photos and attachments */}
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <div className="mb-4 flex items-center gap-2">
                            <ImageIcon size={19} className="text-teal-600" />
                            <h2 className="font-semibold text-gray-900">
                                Photos & Attachments
                            </h2>
                        </div>

                        {/* Only Tenants can upload original request photos. */}
                        {canUploadRequestPhotos && (
                            <>
                                <div className="rounded-lg border-2 border-dashed border-gray-200 p-5 text-center">
                                    <Upload size={25} className="mx-auto text-gray-400" />

                                    <label className="mt-3 inline-block cursor-pointer text-sm font-medium text-teal-700 hover:text-teal-800">
                                        Select photos

                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            multiple
                                            className="hidden"
                                            disabled={isUploading}
                                            onChange={(event) => {
                                                const files = Array.from(
                                                    event.target.files ?? []
                                                )

                                                if (files.length > 5) {
                                                    setUploadError(
                                                        'You can select a maximum of five photos.'
                                                    )
                                                    setSelectedFiles([])
                                                } else if (
                                                    files.some((file) =>
                                                        ![
                                                            'image/jpeg',
                                                            'image/png',
                                                            'image/webp',
                                                        ].includes(file.type)
                                                    )
                                                ) {
                                                    setUploadError(
                                                        'Only JPEG, PNG and WebP images are allowed.'
                                                    )
                                                    setSelectedFiles([])
                                                } else if (
                                                    files.some(
                                                        (file) =>
                                                            file.size >
                                                            5 * 1024 * 1024
                                                    )
                                                ) {
                                                    setUploadError(
                                                        'Each photo must be 5 MB or smaller.'
                                                    )
                                                    setSelectedFiles([])
                                                } else {
                                                    setUploadError('')
                                                    setSelectedFiles(files)
                                                }

                                                event.target.value = ''
                                            }}
                                        />
                                    </label>

                                    <p className="mt-1 text-xs text-gray-400">
                                        JPEG, PNG or WebP · Maximum 5 photos · 5 MB each
                                    </p>

                                    {selectedFiles.length > 0 && (
                                        <div className="mt-4 text-left">
                                            <p className="mb-2 text-sm font-medium text-gray-700">
                                                Selected photos ({selectedFiles.length})
                                            </p>

                                            {selectedFiles.map((file, index) => (
                                                <p
                                                    key={`${file.name}-${index}`}
                                                    className="truncate py-1 text-xs text-gray-500"
                                                >
                                                    {file.name}
                                                </p>
                                            ))}
                                        </div>
                                    )}

                                    {selectedFiles.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={handleUpload}
                                            disabled={isUploading}
                                            className="mt-4 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            {isUploading
                                                ? 'Uploading...'
                                                : 'Upload Photos'}
                                        </button>
                                    )}
                                </div>

                                {uploadError && (
                                    <p className="mt-3 text-sm text-red-600">
                                        {uploadError}
                                    </p>
                                )}

                                {uploadSuccess && (
                                    <p className="mt-3 text-sm text-green-600">
                                        {uploadSuccess}
                                    </p>
                                )}
                            </>
                        )}

                        {/* All authorized roles can view existing request photos. */}
                        <div className="mt-5">
                            <p className="mb-3 text-sm font-medium text-gray-800">
                                Uploaded photos ({request.attachments?.length ?? 0})
                            </p>

                            {!request.attachments?.length ? (
                                <p className="text-sm text-gray-500">
                                    No photos have been uploaded yet.
                                </p>
                            ) : (
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    {request.attachments.map((attachment) => {
                                        const imageUrl = imageUrls[attachment.id]

                                        return (
                                            <div
                                                key={attachment.id}
                                                className="overflow-hidden rounded-lg border border-gray-200"
                                            >
                                                {imageUrl ? (
                                                    <a
                                                        href={imageUrl}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="block"
                                                        title="Open full-size image"
                                                    >
                                                        <img
                                                            src={imageUrl}
                                                            alt={`Maintenance request photo ${attachment.id}`}
                                                            className="h-48 w-full object-cover transition-transform hover:scale-105"
                                                        />
                                                    </a>
                                                ) : (
                                                    <div className="flex h-48 items-center justify-center bg-gray-50 text-sm text-gray-400">
                                                        <ImageIcon size={22} className="mr-2" />
                                                        Loading image...
                                                    </div>
                                                )}

                                                <div className="p-3">
                                                    <p className="text-sm font-medium text-gray-800">
                                                        Photo #{attachment.id}
                                                    </p>

                                                    <p className="mt-1 text-xs text-gray-500">
                                                        Uploaded by {attachment.uploadedByName}
                                                    </p>

                                                    <p className="mt-1 text-xs text-gray-400">
                                                        {formatDate(attachment.uploadedAt)}
                                                    </p>

                                                    {imageUrl && (
                                                        <a
                                                            href={imageUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="mt-2 inline-block text-xs font-medium text-teal-700 hover:text-teal-800"
                                                        >
                                                            View full image
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </section>

                    {/* Request history */}
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <div className="mb-6 flex items-center gap-2">
                            <Clock size={19} className="text-teal-600" />
                            <h2 className="font-semibold text-gray-900">
                                Request History
                            </h2>
                        </div>

                        {!request.history?.length ? (
                            <p className="text-sm text-gray-500">
                                No history available.
                            </p>
                        ) : (
                            <div className="space-y-6">
                                {request.history.map((history) => (
                                    <div key={history.id} className="flex gap-4">
                                        <div className="flex flex-col items-center">
                                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                                                <Clock size={17} />
                                            </div>
                                            <div className="mt-2 h-full w-px bg-gray-200" />
                                        </div>

                                        <div className="min-w-0 flex-1 pb-2">
                                            <p className="font-medium text-gray-900">
                                                {history.previousStatus} → {history.newStatus}
                                            </p>

                                            <p className="mt-1 text-sm text-gray-600">
                                                {history.notes}
                                            </p>

                                            <p className="mt-2 text-xs text-gray-400">
                                                {history.changedByName} · {formatDate(history.changedAt)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                {/* Property and reporter information */}
                <div className="space-y-6">

                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <h2 className="mb-5 font-semibold text-gray-900">
                            Property Information
                        </h2>

                        <div className="space-y-4">
                            <div className="flex items-start gap-3">
                                <MapPin size={19} className="mt-0.5 text-teal-600" />
                                <div>
                                    <p className="text-xs text-gray-400">Property</p>
                                    <p className="mt-1 text-sm font-medium text-gray-800">
                                        {request.propertyName}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Wrench size={19} className="mt-0.5 text-teal-600" />
                                <div>
                                    <p className="text-xs text-gray-400">Unit</p>
                                    <p className="mt-1 text-sm font-medium text-gray-800">
                                        Unit {request.unitNumber}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <CalendarDays size={19} className="mt-0.5 text-teal-600" />
                                <div>
                                    <p className="text-xs text-gray-400">Submitted</p>
                                    <p className="mt-1 text-sm font-medium text-gray-800">
                                        {formatDate(request.createdAt)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <h2 className="mb-5 font-semibold text-gray-900">
                            Reported By
                        </h2>

                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                                <UserRound size={21} />
                            </div>

                            <div>
                                <p className="text-sm font-semibold text-gray-800">
                                    {request.reportedByName}
                                </p>
                                <p className="text-xs text-gray-500">
                                    Tenant / Reporter
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}

export default MaintenanceDetails