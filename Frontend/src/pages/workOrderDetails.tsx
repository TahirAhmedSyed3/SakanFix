
import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
    ArrowLeft,
    CalendarDays,
    MapPin,
    UserRound,
    ClipboardList,
    CheckCircle2,
    Play,
    Check,
    Upload,
    Image as ImageIcon,
    Loader2,
    AlertCircle,
    X,
    FileText,
} from 'lucide-react'

import workOrderService from '../services/workOrderService'
import type { WorkOrder } from '../services/workOrderService'
import useOrganizationStore from '../store/organizationStore'

function WorkOrderDetails() {
    const { id } = useParams()
    const navigate = useNavigate()
    const workOrderId = Number(id)

    const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null)
    const [isLoading, setIsLoading] = useState(true)
    const [isUpdating, setIsUpdating] = useState(false)
    const [isUploading, setIsUploading] = useState(false)

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')
    const [notes, setNotes] = useState('')
    const [selectedFiles, setSelectedFiles] = useState<File[]>([])
    const [images, setImages] = useState<Record<number, string>>({})

    const selectedOrganization = useOrganizationStore(
        (state) => state.selectedOrganization
    )

    const isTechnician = selectedOrganization?.role === 'Technician'

    // Load the selected work order.
    const loadWorkOrder = useCallback(async () => {
        try {
            setIsLoading(true)
            setError('')

            const data = await workOrderService.getById(workOrderId)
            setWorkOrder(data)
        } catch (err) {
            console.error('Failed to load work order:', err)
            setError('Unable to load this work order.')
        } finally {
            setIsLoading(false)
        }
    }, [workOrderId])

    useEffect(() => {
        if (!Number.isInteger(workOrderId) || workOrderId <= 0) {
            setError('Invalid work order ID.')
            setIsLoading(false)
            return
        }

        loadWorkOrder()
    }, [workOrderId, loadWorkOrder])

    // Load completion attachment images securely from the API.
    useEffect(() => {
        if (!workOrder) {
            setImages({})
            return
        }

        let cancelled = false
        const objectUrls: string[] = []

        const loadImages = async () => {
            setImages({})

            const attachments = workOrder.attachments ?? []

            await Promise.all(
                attachments.map(async (attachment) => {
                    try {
                        const blob = await workOrderService.getAttachmentImage(
                            workOrder.id,
                            attachment.id
                        )

                        if (cancelled) return

                        const imageUrl = URL.createObjectURL(blob)
                        objectUrls.push(imageUrl)

                        setImages((previous) => ({
                            ...previous,
                            [attachment.id]: imageUrl,
                        }))
                    } catch (err) {
                        console.error(
                            `Failed to load attachment ${attachment.id}:`,
                            err
                        )
                    }
                })
            )
        }

        loadImages()

        return () => {
            cancelled = true
            objectUrls.forEach((url) => URL.revokeObjectURL(url))
        }
    }, [workOrder])

    // Update work order status.
    const updateStatus = async (status: string) => {
        try {
            setIsUpdating(true)
            setError('')
            setSuccess('')

            const updated = await workOrderService.updateStatus(
                workOrderId,
                {
                    status,
                    notes: notes.trim() || undefined,
                }
            )

            setWorkOrder(updated)
            setNotes('')
            setSuccess(`Work order updated to ${status}.`)
        } catch (err) {
            console.error('Failed to update work order:', err)
            setError('Unable to update work order status. Please try again.')
        } finally {
            setIsUpdating(false)
        }
    }

    // Upload technician completion photos.
    const uploadPhotos = async () => {
        if (selectedFiles.length === 0) {
            setError('Please select at least one photo.')
            return
        }

        try {
            setIsUploading(true)
            setError('')
            setSuccess('')

            await workOrderService.uploadAttachments(
                workOrderId,
                selectedFiles
            )

            setSelectedFiles([])
            setSuccess('Completion photos uploaded successfully.')

            await loadWorkOrder()
        } catch (err) {
            console.error('Photo upload failed:', err)
            setError('Unable to upload photos. Please check the selected files.')
        } finally {
            setIsUploading(false)
        }
    }

    const formatDate = (date: string) => {
        if (!date) return 'Not available'

        const parsedDate = new Date(date)

        if (Number.isNaN(parsedDate.getTime())) {
            return 'Not available'
        }

        return parsedDate.toLocaleString('en-SA', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        })
    }

    const formatCurrency = (amount: number) =>
        `${Number(amount).toLocaleString('en-SA', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })} SAR`

    const getStatusStyle = (status: string) => {
        switch (status?.toLowerCase()) {
            case 'completed':
            case 'approved':
                return 'bg-green-100 text-green-700'

            case 'in progress':
                return 'bg-blue-100 text-blue-700'

            case 'accepted':
                return 'bg-indigo-100 text-indigo-700'

            case 'rejected':
            case 'cancelled':
                return 'bg-red-100 text-red-700'

            default:
                return 'bg-yellow-100 text-yellow-700'
        }
    }

    const getPriorityStyle = (priority: string) => {
        switch (priority?.toLowerCase()) {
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

    if (isLoading) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
                <Loader2 className="mx-auto animate-spin text-teal-600" />

                <p className="mt-3 text-sm text-gray-500">
                    Loading work order...
                </p>
            </div>
        )
    }

    if (!workOrder) {
        return (
            <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
                <AlertCircle className="mx-auto text-red-500" size={32} />

                <p className="mt-3 font-semibold text-gray-900">
                    Work order not found
                </p>

                {error && (
                    <p className="mt-2 text-sm text-red-600">{error}</p>
                )}

                <button
                    onClick={() => navigate('/work-orders')}
                    className="mt-4 text-sm font-semibold text-teal-700"
                >
                    Back to Work Orders
                </button>
            </div>
        )
    }

    const status = workOrder.status?.toLowerCase() ?? ''
    const quotation = workOrder.quotation
    const quotationStatus = quotation?.status?.toLowerCase() ?? ''

    const isCompleted = status === 'completed'
    const isCancelled = status === 'cancelled'
    const canUploadPhotos = status === 'in progress' && isTechnician

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <button
                    onClick={() => navigate('/work-orders')}
                    className="mb-4 flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-teal-700"
                >
                    <ArrowLeft size={16} />
                    Back to Work Orders
                </button>

                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                        <p className="text-sm font-medium text-teal-600">
                            Maintenance Management
                        </p>

                        <h1 className="mt-1 text-2xl font-bold text-gray-900">
                            WO-{String(workOrder.id).padStart(4, '0')}
                        </h1>

                        <p className="mt-1 text-sm text-gray-500">
                            Work order details and progress
                        </p>
                    </div>

                    <span
                        className={`w-fit rounded-full px-3 py-1.5 text-sm font-semibold ${getStatusStyle(workOrder.status)}`}
                    >
                        {workOrder.status}
                    </span>
                </div>
            </div>

            {/* Notifications */}
            {error && (
                <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <span>{error}</span>

                    <button
                        onClick={() => setError('')}
                        aria-label="Dismiss error"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            {success && (
                <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    <span>{success}</span>

                    <button
                        onClick={() => setSuccess('')}
                        aria-label="Dismiss success message"
                    >
                        <X size={16} />
                    </button>
                </div>
            )}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    {/* Issue details */}
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getPriorityStyle(workOrder.priority)}`}
                            >
                                {workOrder.priority} Priority
                            </span>

                            <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                                {workOrder.category}
                            </span>
                        </div>

                        <h2 className="mt-4 text-xl font-bold text-gray-900">
                            {workOrder.title}
                        </h2>

                        <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                            {workOrder.description}
                        </p>
                    </section>

                    {/* Approved quotation - read only */}
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <div className="flex items-center gap-2">
                            <FileText size={20} className="text-teal-600" />

                            <h2 className="font-semibold text-gray-900">
                                Approved Quotation
                            </h2>
                        </div>

                        {quotation ? (
                            <div className="mt-5 space-y-5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <p className="text-xs text-gray-500">
                                            Quotation total
                                        </p>

                                        <p className="mt-1 text-2xl font-bold text-gray-900">
                                            {formatCurrency(quotation.totalAmount)}
                                        </p>
                                    </div>

                                    <span
                                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(quotation.status)}`}
                                    >
                                        {quotation.status}
                                    </span>
                                </div>

                                <div>
                                    <p className="text-xs font-medium text-gray-500">
                                        Proposed work
                                    </p>

                                    <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                                        {quotation.workDescription}
                                    </p>
                                </div>

                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[420px] text-left text-sm">
                                        <thead>
                                            <tr className="border-b border-gray-200 text-xs text-gray-500">
                                                <th className="py-3 pr-3 font-medium">
                                                    Description
                                                </th>

                                                <th className="px-3 py-3 text-right font-medium">
                                                    Qty
                                                </th>

                                                <th className="px-3 py-3 text-right font-medium">
                                                    Unit price
                                                </th>

                                                <th className="py-3 pl-3 text-right font-medium">
                                                    Total
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {(quotation.items ?? []).map((item) => (
                                                <tr
                                                    key={item.id}
                                                    className="border-b border-gray-100 last:border-0"
                                                >
                                                    <td className="py-3 pr-3 text-gray-800">
                                                        {item.description}
                                                    </td>

                                                    <td className="px-3 py-3 text-right text-gray-600">
                                                        {item.quantity}
                                                    </td>

                                                    <td className="px-3 py-3 text-right text-gray-600">
                                                        {formatCurrency(item.unitPrice)}
                                                    </td>

                                                    <td className="py-3 pl-3 text-right font-medium text-gray-900">
                                                        {formatCurrency(item.totalPrice)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="border-t border-gray-100 pt-4 text-xs text-gray-500">
                                    Submitted by {quotation.createdByName}

                                    {quotation.createdAt
                                        ? ` · ${formatDate(quotation.createdAt)}`
                                        : ''}
                                </div>

                                {quotationStatus === 'approved' && (
                                    <div className="rounded-lg border border-green-200 bg-green-50 p-4">
                                        <p className="flex items-center gap-2 text-sm font-semibold text-green-800">
                                            <CheckCircle2 size={17} />
                                            Quotation approved
                                        </p>

                                        <p className="mt-1 text-xs text-green-700">
                                            Approved by {quotation.approvedByName || 'Owner/Manager'}

                                            {quotation.approvedAt
                                                ? ` · ${formatDate(quotation.approvedAt)}`
                                                : ''}
                                        </p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <p className="mt-4 text-sm text-gray-500">
                                No quotation is associated with this work order.
                            </p>
                        )}
                    </section>

                    {/* Property information */}
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <h2 className="font-semibold text-gray-900">
                            Property Information
                        </h2>

                        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
                            <div className="flex items-start gap-3">
                                <MapPin
                                    className="mt-0.5 text-teal-600"
                                    size={19}
                                />

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Property
                                    </p>

                                    <p className="mt-1 font-medium text-gray-900">
                                        {workOrder.propertyName}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <ClipboardList
                                    className="mt-0.5 text-teal-600"
                                    size={19}
                                />

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Unit
                                    </p>

                                    <p className="mt-1 font-medium text-gray-900">
                                        {workOrder.unitNumber}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <UserRound
                                    className="mt-0.5 text-teal-600"
                                    size={19}
                                />

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Assigned Technician
                                    </p>

                                    <p className="mt-1 font-medium text-gray-900">
                                        {workOrder.assignedTechnicianName}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <CalendarDays
                                    className="mt-0.5 text-teal-600"
                                    size={19}
                                />

                                <div>
                                    <p className="text-xs text-gray-500">
                                        Assigned Date
                                    </p>

                                    <p className="mt-1 font-medium text-gray-900">
                                        {formatDate(workOrder.assignedAt)}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Completion photos */}
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <div className="flex items-center gap-2">
                            <ImageIcon size={19} className="text-teal-600" />

                            <h2 className="font-semibold text-gray-900">
                                Completion Photos
                            </h2>
                        </div>

                        {(workOrder.attachments ?? []).length === 0 ? (
                            <p className="mt-4 text-sm text-gray-500">
                                No completion photos uploaded yet.
                            </p>
                        ) : (
                            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                                {workOrder.attachments.map((attachment) => (
                                    <div key={attachment.id}>
                                        {images[attachment.id] ? (
                                            <a
                                                href={images[attachment.id]}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <img
                                                    src={images[attachment.id]}
                                                    alt="Work order completion"
                                                    className="h-36 w-full rounded-lg border border-gray-200 object-cover"
                                                />
                                            </a>
                                        ) : (
                                            <div className="flex h-36 items-center justify-center rounded-lg bg-gray-100">
                                                <Loader2 className="animate-spin text-gray-400" />
                                            </div>
                                        )}

                                        <p className="mt-2 text-xs text-gray-500">
                                            Uploaded by {attachment.uploadedByName}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        )}

                        {canUploadPhotos && (
                            <div className="mt-6 border-t border-gray-100 pt-5">
                                <label className="block text-sm font-medium text-gray-700">
                                    Upload completion photos
                                </label>

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    multiple
                                    onChange={(event) =>
                                        setSelectedFiles(
                                            Array.from(event.target.files || [])
                                        )
                                    }
                                    className="mt-3 block w-full text-sm text-gray-600 file:mr-4 file:rounded-lg file:border-0 file:bg-teal-50 file:px-4 file:py-2 file:font-semibold file:text-teal-700 hover:file:bg-teal-100"
                                />

                                {selectedFiles.length > 0 && (
                                    <p className="mt-2 text-xs text-gray-500">
                                        {selectedFiles.length} photo(s) selected
                                    </p>
                                )}

                                <button
                                    onClick={uploadPhotos}
                                    disabled={
                                        isUploading ||
                                        selectedFiles.length === 0
                                    }
                                    className="mt-4 flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    {isUploading ? (
                                        <Loader2
                                            size={16}
                                            className="animate-spin"
                                        />
                                    ) : (
                                        <Upload size={16} />
                                    )}

                                    Upload Photos
                                </button>
                            </div>
                        )}
                    </section>

                    {/* Work order history */}
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <h2 className="font-semibold text-gray-900">
                            Work Order History
                        </h2>

                        {(workOrder.history ?? []).length === 0 ? (
                            <p className="mt-4 text-sm text-gray-500">
                                No status history available.
                            </p>
                        ) : (
                            <div className="mt-5 space-y-5">
                                {workOrder.history.map((item) => (
                                    <div
                                        key={item.id}
                                        className="flex gap-3"
                                    >
                                        <div className="mt-1">
                                            <CheckCircle2
                                                size={19}
                                                className="text-teal-600"
                                            />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-gray-900">
                                                {item.previousStatus} → {item.newStatus}
                                            </p>

                                            {item.notes && (
                                                <p className="mt-1 text-sm text-gray-600">
                                                    {item.notes}
                                                </p>
                                            )}

                                            <p className="mt-2 text-xs text-gray-400">
                                                {item.changedByName} · {formatDate(item.changedAt)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>

                {/* Work order progress and technician actions */}
                <div className="space-y-6">
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <h2 className="font-semibold text-gray-900">
                            {isTechnician
                                ? 'Update Progress'
                                : 'Work Progress'}
                        </h2>

                        {!isTechnician ? (
                            <p className="mt-4 text-sm text-gray-500">
                                Progress updates and work order actions are managed by the assigned technician.
                            </p>
                        ) : isCompleted || isCancelled ? (
                            <p className="mt-4 text-sm text-gray-500">
                                This work order is {status}. No further progress updates are available.
                            </p>
                        ) : (
                            <>
                                <label className="mt-4 block text-sm font-medium text-gray-700">
                                    Progress notes
                                </label>

                                <textarea
                                    value={notes}
                                    onChange={(event) =>
                                        setNotes(event.target.value)
                                    }
                                    rows={4}
                                    placeholder="Describe the work performed or inspection findings..."
                                    className="mt-2 w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                                />

                                <div className="mt-4 space-y-3">
                                    {/* Accept work order */}
                                    {status === 'assigned' && (
                                        <button
                                            onClick={() =>
                                                updateStatus('Accepted')
                                            }
                                            disabled={isUpdating}
                                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                                        >
                                            {isUpdating ? (
                                                <Loader2
                                                    size={17}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <Check size={17} />
                                            )}

                                            Accept Work Order
                                        </button>
                                    )}

                                    {/* Start work - quotation must be approved */}
                                    {status === 'accepted' && (
                                        quotationStatus === 'approved' ? (
                                            <button
                                                onClick={() =>
                                                    updateStatus('In Progress')
                                                }
                                                disabled={isUpdating}
                                                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                            >
                                                {isUpdating ? (
                                                    <Loader2
                                                        size={17}
                                                        className="animate-spin"
                                                    />
                                                ) : (
                                                    <Play size={17} />
                                                )}

                                                Start Work
                                            </button>
                                        ) : (
                                            <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                                                This work order cannot start because its quotation is not approved. Contact the Owner or Manager.
                                            </p>
                                        )
                                    )}

                                    {/* Complete work order */}
                                    {status === 'in progress' && (
                                        <button
                                            onClick={() =>
                                                updateStatus('Completed')
                                            }
                                            disabled={isUpdating}
                                            className="flex w-full items-center justify-center gap-2 rounded-lg bg-green-600 px-4 py-3 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                                        >
                                            {isUpdating ? (
                                                <Loader2
                                                    size={17}
                                                    className="animate-spin"
                                                />
                                            ) : (
                                                <CheckCircle2 size={17} />
                                            )}

                                            Complete Work Order
                                        </button>
                                    )}

                                    {isUpdating && (
                                        <p className="text-center text-xs text-gray-500">
                                            Updating work order...
                                        </p>
                                    )}
                                </div>
                            </>
                        )}
                    </section>

                    {/* Completion information */}
                    <section className="rounded-xl border border-gray-200 bg-white p-6">
                        <h2 className="font-semibold text-gray-900">
                            Completion Information
                        </h2>

                        <div className="mt-4 space-y-4">
                            <div>
                                <p className="text-xs text-gray-500">
                                    Completion Date
                                </p>

                                <p className="mt-1 text-sm font-medium text-gray-900">
                                    {workOrder.completedAt
                                        ? formatDate(workOrder.completedAt)
                                        : 'Not completed yet'}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs text-gray-500">
                                    Actual Cost
                                </p>

                                <p className="mt-1 text-sm font-medium text-gray-900">
                                    {workOrder.actualCost !== null &&
                                        workOrder.actualCost !== undefined
                                        ? formatCurrency(workOrder.actualCost)
                                        : 'Not recorded'}
                                </p>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    )
}

export default WorkOrderDetails
