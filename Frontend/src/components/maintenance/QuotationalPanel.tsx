
import { useCallback, useEffect, useState } from 'react'
import {
    BadgeCheck,
    BriefcaseBusiness,
    Calculator,
    CheckCircle2,
    Clock,
    Loader2,
    Plus,
    Send,
    Trash2,
    XCircle,
    X,
    Check,
    AlertTriangle,
} from 'lucide-react'

import quotationService from '../../services/quotationService'
import type {
    Quotation,
    QuotationItemInput,
} from '../../services/quotationService'

interface QuotationPanelProps {
    maintenanceRequestId: number
    userRole: string
    requestStatus: string
    onRequestUpdated?: () => void
    onWorkOrderCreated?: (workOrderId: number | null) => void
}

interface QuotationDraftItem {
    description: string
    quantity: string
    unitPrice: string
}

type ConfirmationAction =
    | { type: 'select'; quotation: Quotation }
    | { type: 'reject' }
    | null

type ModalStatus = 'confirm' | 'loading' | 'success' | 'error'

const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-SA', {
        style: 'currency',
        currency: 'SAR',
        minimumFractionDigits: 2,
    }).format(amount)

function QuotationPanel({
    maintenanceRequestId,
    userRole,
    requestStatus,
    onRequestUpdated,
    onWorkOrderCreated,
}: QuotationPanelProps) {
    const isManager =
        userRole === 'Owner' || userRole === 'Manager'

    const isTechnician = userRole === 'Technician'

    const [quotations, setQuotations] = useState<Quotation[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [isOpening, setIsOpening] = useState(false)

    const [processingQuotationId, setProcessingQuotationId] =
        useState<number | null>(null)

    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const [workDescription, setWorkDescription] = useState('')

    const [items, setItems] = useState<QuotationDraftItem[]>([
        { description: '', quantity: '1', unitPrice: '0' },
    ])

    const [rejectionReason, setRejectionReason] = useState('')
    const [showRejectForm, setShowRejectForm] = useState(false)

    // Custom confirmation modal state.
    const [confirmation, setConfirmation] =
        useState<ConfirmationAction>(null)

    const [modalStatus, setModalStatus] =
        useState<ModalStatus>('confirm')

    const [modalError, setModalError] = useState('')

    const isOpenForBidding =
        requestStatus === 'Open for Bidding'

    const loadQuotations = useCallback(async () => {
        try {
            setIsLoading(true)
            setError('')

            const data =
                await quotationService.getForMaintenanceRequest(
                    maintenanceRequestId
                )

            setQuotations(data)

            if (isTechnician && data.length > 0) {
                const ownQuotation = data[0]

                if (ownQuotation.status === 'Pending') {
                    setWorkDescription(ownQuotation.workDescription)

                    setItems(
                        ownQuotation.items.map(item => ({
                            description: item.description,
                            quantity: String(item.quantity),
                            unitPrice: String(item.unitPrice),
                        }))
                    )
                }
            }
        } catch (err: any) {
            console.error('Failed to load quotations:', err)

            setError(
                err.response?.data?.message ||
                'Unable to load quotations.'
            )
        } finally {
            setIsLoading(false)
        }
    }, [maintenanceRequestId, isTechnician])

    useEffect(() => {
        if (!isOpenForBidding) {
            setQuotations([])
            return
        }

        loadQuotations()
    }, [isOpenForBidding, loadQuotations])

    // Close modal with Escape, except while an action is processing.
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape' && modalStatus !== 'loading') {
                setConfirmation(null)
                setModalError('')
            }
        }

        window.addEventListener('keydown', handleKeyDown)

        return () => {
            window.removeEventListener('keydown', handleKeyDown)
        }
    }, [modalStatus])

    const addItem = () => {
        setItems(current => [
            ...current,
            { description: '', quantity: '1', unitPrice: '0' },
        ])
    }

    const removeItem = (index: number) => {
        setItems(current =>
            current.filter((_, itemIndex) => itemIndex !== index)
        )
    }

    const updateItem = (
        index: number,
        field: keyof QuotationDraftItem,
        value: string
    ) => {
        setItems(current =>
            current.map((item, itemIndex) =>
                itemIndex === index
                    ? { ...item, [field]: value }
                    : item
            )
        )
    }

    const estimatedTotal = items.reduce(
        (total, item) =>
            total +
            (Number(item.quantity) || 0) *
            (Number(item.unitPrice) || 0),
        0
    )

    const ownQuotation = isTechnician ? quotations[0] : undefined

    const canRevise =
        ownQuotation?.status === 'Pending'

    const handleSubmit = async () => {
        setError('')
        setSuccess('')

        if (!workDescription.trim()) {
            setError('Please describe the proposed work.')
            return
        }

        if (items.length === 0 || items.length > 50) {
            setError('Add between 1 and 50 quotation items.')
            return
        }

        if (
            items.some(item =>
                !item.description.trim() ||
                item.quantity.trim() === '' ||
                item.unitPrice.trim() === '' ||
                !Number.isFinite(Number(item.quantity)) ||
                Number(item.quantity) <= 0 ||
                !Number.isFinite(Number(item.unitPrice)) ||
                Number(item.unitPrice) < 0
            )
        ) {
            setError(
                'Enter a valid description, quantity and unit price for every item.'
            )
            return
        }

        try {
            setIsSubmitting(true)

            const quotationItems: QuotationItemInput[] =
                items.map(item => ({
                    description: item.description.trim(),
                    quantity: Number(item.quantity),
                    unitPrice: Number(item.unitPrice),
                }))

            await quotationService.submit(
                maintenanceRequestId,
                {
                    workDescription: workDescription.trim(),
                    items: quotationItems,
                }
            )

            setSuccess(
                canRevise
                    ? 'Your quotation has been updated.'
                    : 'Your quotation has been submitted successfully.'
            )

            await loadQuotations()
            onRequestUpdated?.()
        } catch (err: any) {
            console.error('Quotation submission failed:', err)

            setError(
                err.response?.data?.message ||
                err.response?.data?.title ||
                'Unable to submit quotation. Please try again.'
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleOpenBidding = async () => {
        try {
            setIsOpening(true)
            setError('')
            setSuccess('')

            await quotationService.openForBidding(
                maintenanceRequestId
            )

            setSuccess('Request successfully opened for bidding.')
            onRequestUpdated?.()
        } catch (err: any) {
            setError(
                err.response?.data?.message ||
                'Unable to open this request for bidding.'
            )
        } finally {
            setIsOpening(false)
        }
    }

    // Open the custom selection confirmation modal.
    const handleSelect = (quotation: Quotation) => {
        setConfirmation({
            type: 'select',
            quotation,
        })

        setModalStatus('confirm')
        setModalError('')
    }

    // Open the custom rejection confirmation modal.
    const handleRejectAll = () => {
        if (!rejectionReason.trim()) {
            setError('Please provide a rejection reason.')
            return
        }

        setConfirmation({ type: 'reject' })
        setModalStatus('confirm')
        setModalError('')
    }

    // Execute the confirmed action.
    const executeConfirmation = async () => {
        if (!confirmation) return

        setModalStatus('loading')
        setModalError('')
        setError('')
        setSuccess('')

        try {
            if (confirmation.type === 'select') {
                const quotation = confirmation.quotation

                setProcessingQuotationId(quotation.id)

                const result = await quotationService.select(
                    maintenanceRequestId,
                    quotation.id
                )

                setModalStatus('success')

                setSuccess(
                    `Quotation selected. Work Order created for ${quotation.createdByName}.`
                )

                onWorkOrderCreated?.(result.workOrderId)
                onRequestUpdated?.()

                await loadQuotations()
            } else {
                setProcessingQuotationId(-1)

                await quotationService.rejectAll(
                    maintenanceRequestId,
                    rejectionReason.trim()
                )

                setModalStatus('success')

                setSuccess(
                    'All pending quotations were rejected. The request has returned to Submitted.'
                )

                setShowRejectForm(false)
                setRejectionReason('')

                onRequestUpdated?.()
            }
        } catch (err: any) {
            console.error('Quotation review failed:', err)

            setModalError(
                err.response?.data?.message ||
                err.response?.data?.title ||
                (
                    confirmation.type === 'select'
                        ? 'Unable to select this quotation. Please try again.'
                        : 'Unable to reject quotations. Please try again.'
                )
            )

            setModalStatus('error')
        } finally {
            setProcessingQuotationId(null)
        }
    }

    const closeModal = () => {
        if (modalStatus === 'loading') return

        setConfirmation(null)
        setModalStatus('confirm')
        setModalError('')
    }

    if (!isManager && !isTechnician) return null

    const isSelecting = confirmation?.type === 'select'
    const selectedQuotation =
        confirmation?.type === 'select'
            ? confirmation.quotation
            : null

    return (
        <>
            <section className="rounded-xl border border-gray-200 bg-white p-6">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <BriefcaseBusiness
                            size={20}
                            className="text-teal-600"
                        />

                        <h2 className="font-semibold text-gray-900">
                            Technician Quotations
                        </h2>
                    </div>

                    {isOpenForBidding && (
                        <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">
                            Open for Bidding
                        </span>
                    )}
                </div>

                {error && (
                    <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="mb-4 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                        {success}
                    </div>
                )}

                {/* Owner / Manager: Open request for bidding */}
                {isManager && requestStatus === 'Submitted' && (
                    <div className="rounded-lg border border-gray-200 bg-gray-50 p-5">
                        <h3 className="font-semibold text-gray-900">
                            Request Technician Quotations
                        </h3>

                        <p className="mt-2 text-sm text-gray-600">
                            Publish this maintenance request so active technicians
                            in your organization can submit their proposed work
                            and pricing.
                        </p>

                        <button
                            type="button"
                            onClick={handleOpenBidding}
                            disabled={isOpening}
                            className="mt-4 flex items-center gap-2 rounded-lg bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                        >
                            {isOpening
                                ? <Loader2 size={17} className="animate-spin" />
                                : <Send size={17} />
                            }

                            {isOpening
                                ? 'Opening Bidding...'
                                : 'Open for Bidding'
                            }
                        </button>
                    </div>
                )}

                {!isOpenForBidding && requestStatus !== 'Submitted' && (
                    <p className="text-sm text-gray-500">
                        {requestStatus === 'Assigned'
                            ? 'A quotation has been selected and a Work Order has been created.'
                            : 'Quotations are not currently being accepted for this request.'
                        }
                    </p>
                )}

                {isOpenForBidding && isLoading && (
                    <div className="flex items-center justify-center gap-2 py-8 text-sm text-gray-500">
                        <Loader2 size={18} className="animate-spin" />
                        Loading quotations...
                    </div>
                )}

                {/* Technician: Submit or revise their own quotation */}
                {isOpenForBidding && isTechnician && (
                    <div className="mb-6 rounded-lg border border-gray-200 p-5">
                        <h3 className="font-semibold text-gray-900">
                            {canRevise
                                ? 'Revise Your Quotation'
                                : 'Submit Your Quotation'
                            }
                        </h3>

                        {ownQuotation &&
                            ownQuotation.status !== 'Pending' && (
                                <p className="mt-2 text-sm text-gray-600">
                                    Your quotation status: {ownQuotation.status}
                                </p>
                            )
                        }

                        {(!ownQuotation || canRevise) && (
                            <>
                                <div className="mt-4">
                                    <label className="mb-2 block text-sm font-medium text-gray-700">
                                        Proposed Work Description
                                    </label>

                                    <textarea
                                        value={workDescription}
                                        onChange={event =>
                                            setWorkDescription(event.target.value)
                                        }
                                        maxLength={1000}
                                        rows={4}
                                        placeholder="Describe the inspection, repair and work you propose to perform..."
                                        className="w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                                    />
                                </div>

                                <div className="mt-5">
                                    <div className="mb-3 flex items-center justify-between">
                                        <h4 className="text-sm font-semibold text-gray-800">
                                            Cost Breakdown
                                        </h4>

                                        <button
                                            type="button"
                                            onClick={addItem}
                                            disabled={items.length >= 50}
                                            className="flex items-center gap-1 text-sm font-medium text-teal-700 hover:text-teal-800 disabled:opacity-40"
                                        >
                                            <Plus size={16} />
                                            Add Item
                                        </button>
                                    </div>

                                    <div className="space-y-3">
                                        {items.map((item, index) => (
                                            <div
                                                key={index}
                                                className="rounded-lg border border-gray-200 bg-gray-50 p-3"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-semibold text-gray-500">
                                                        ITEM {index + 1}
                                                    </span>

                                                    {items.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                removeItem(index)
                                                            }
                                                            className="text-red-500 hover:text-red-700"
                                                            aria-label="Remove item"
                                                        >
                                                            <Trash2 size={16} />
                                                        </button>
                                                    )}
                                                </div>

                                                <input
                                                    value={item.description}
                                                    onChange={event =>
                                                        updateItem(
                                                            index,
                                                            'description',
                                                            event.target.value
                                                        )
                                                    }
                                                    maxLength={300}
                                                    placeholder="e.g. AC compressor inspection"
                                                    className="mt-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                                                />

                                                <div className="mt-3 grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="mb-1 block text-xs text-gray-500">
                                                            Quantity
                                                        </label>

                                                        <input
                                                            type="text"
                                                            inputMode="decimal"
                                                            value={item.quantity}
                                                            onChange={event =>
                                                                updateItem(
                                                                    index,
                                                                    'quantity',
                                                                    event.target.value
                                                                )
                                                            }
                                                            placeholder="1"
                                                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                                                        />
                                                    </div>

                                                    <div>
                                                        <label className="mb-1 block text-xs text-gray-500">
                                                            Unit Price (SAR)
                                                        </label>

                                                        <input
                                                            type="text"
                                                            inputMode="decimal"
                                                            value={item.unitPrice}
                                                            onChange={event =>
                                                                updateItem(
                                                                    index,
                                                                    'unitPrice',
                                                                    event.target.value
                                                                )
                                                            }
                                                            placeholder="0.00"
                                                            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-teal-500"
                                                        />
                                                    </div>
                                                </div>

                                                <p className="mt-2 text-right text-xs font-medium text-gray-600">
                                                    Subtotal: {formatCurrency(
                                                        (Number(item.quantity) || 0) *
                                                        (Number(item.unitPrice) || 0)
                                                    )}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="mt-5 flex items-center justify-between rounded-lg bg-teal-50 p-4">
                                    <div className="flex items-center gap-2 text-sm font-medium text-teal-800">
                                        <Calculator size={18} />
                                        Estimated Total
                                    </div>

                                    <span className="text-lg font-bold text-teal-800">
                                        {formatCurrency(estimatedTotal)}
                                    </span>
                                </div>

                                <button
                                    type="button"
                                    onClick={handleSubmit}
                                    disabled={isSubmitting}
                                    className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                                >
                                    {isSubmitting
                                        ? <Loader2 size={17} className="animate-spin" />
                                        : <Send size={17} />
                                    }

                                    {isSubmitting
                                        ? 'Submitting...'
                                        : canRevise
                                            ? 'Update Quotation'
                                            : 'Submit Quotation'
                                    }
                                </button>
                            </>
                        )}
                    </div>
                )}

                {/* Owner / Manager: Compare submitted quotations */}
                {isOpenForBidding && isManager && !isLoading && (
                    <div>
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="font-semibold text-gray-900">
                                Received Quotations
                            </h3>

                            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
                                {quotations.length} received
                            </span>
                        </div>

                        {quotations.length === 0 ? (
                            <div className="rounded-lg border border-dashed border-gray-300 p-8 text-center">
                                <Clock
                                    size={26}
                                    className="mx-auto text-gray-400"
                                />

                                <p className="mt-3 text-sm font-medium text-gray-700">
                                    No quotations received yet.
                                </p>

                                <p className="mt-1 text-xs text-gray-500">
                                    Technicians can now submit their proposals.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {quotations.map(quotation => (
                                    <div
                                        key={quotation.id}
                                        className="rounded-lg border border-gray-200 p-5"
                                    >
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div>
                                                <p className="font-semibold text-gray-900">
                                                    {quotation.createdByName}
                                                </p>

                                                <p className="mt-1 text-xs text-gray-500">
                                                    Submitted {new Date(
                                                        quotation.createdAt
                                                    ).toLocaleString('en-SA')}
                                                </p>
                                            </div>

                                            <div className="text-right">
                                                <p className="text-xs text-gray-500">
                                                    Quoted Price
                                                </p>

                                                <p className="text-xl font-bold text-teal-700">
                                                    {formatCurrency(
                                                        quotation.totalAmount
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-4 rounded-lg bg-gray-50 p-4">
                                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Proposed Work
                                            </p>

                                            <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
                                                {quotation.workDescription}
                                            </p>
                                        </div>

                                        <div className="mt-4">
                                            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                                                Cost Breakdown
                                            </p>

                                            <div className="overflow-x-auto">
                                                <table className="w-full text-left text-sm">
                                                    <thead>
                                                        <tr className="border-b border-gray-200 text-xs text-gray-500">
                                                            <th className="py-2 pr-3 font-medium">
                                                                Description
                                                            </th>

                                                            <th className="px-2 py-2 text-right font-medium">
                                                                Qty
                                                            </th>

                                                            <th className="px-2 py-2 text-right font-medium">
                                                                Unit Price
                                                            </th>

                                                            <th className="py-2 pl-2 text-right font-medium">
                                                                Total
                                                            </th>
                                                        </tr>
                                                    </thead>

                                                    <tbody>
                                                        {quotation.items.map(item => (
                                                            <tr
                                                                key={item.id}
                                                                className="border-b border-gray-100 last:border-0"
                                                            >
                                                                <td className="py-3 pr-3 text-gray-700">
                                                                    {item.description}
                                                                </td>

                                                                <td className="px-2 py-3 text-right text-gray-600">
                                                                    {item.quantity}
                                                                </td>

                                                                <td className="px-2 py-3 text-right text-gray-600">
                                                                    {formatCurrency(item.unitPrice)}
                                                                </td>

                                                                <td className="py-3 pl-2 text-right font-medium text-gray-800">
                                                                    {formatCurrency(item.totalPrice)}
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </div>

                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                            <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-800">
                                                {quotation.status}
                                            </span>

                                            {quotation.status === 'Pending' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelect(quotation)}
                                                    disabled={processingQuotationId !== null}
                                                    className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                                                >
                                                    {processingQuotationId === quotation.id
                                                        ? <Loader2 size={16} className="animate-spin" />
                                                        : <CheckCircle2 size={16} />
                                                    }

                                                    Select Technician
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {quotations.some(q => q.status === 'Pending') && (
                            <div className="mt-6 border-t border-gray-100 pt-5">
                                {!showRejectForm ? (
                                    <button
                                        type="button"
                                        onClick={() => setShowRejectForm(true)}
                                        className="flex items-center gap-2 text-sm font-medium text-red-600 hover:text-red-700"
                                    >
                                        <XCircle size={17} />
                                        Reject All Quotations
                                    </button>
                                ) : (
                                    <div className="rounded-lg border border-red-200 bg-red-50 p-4">
                                        <label className="mb-2 block text-sm font-semibold text-red-800">
                                            Reason for rejecting all quotations
                                        </label>

                                        <textarea
                                            value={rejectionReason}
                                            onChange={event =>
                                                setRejectionReason(event.target.value)
                                            }
                                            maxLength={500}
                                            rows={3}
                                            placeholder="Explain why these quotations are being rejected..."
                                            className="w-full rounded-lg border border-red-200 bg-white p-3 text-sm outline-none focus:border-red-400"
                                        />

                                        <div className="mt-3 flex flex-wrap gap-2">
                                            <button
                                                type="button"
                                                onClick={handleRejectAll}
                                                disabled={
                                                    processingQuotationId !== null ||
                                                    !rejectionReason.trim()
                                                }
                                                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                                            >
                                                Confirm Rejection
                                            </button>

                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setShowRejectForm(false)
                                                    setRejectionReason('')
                                                }}
                                                className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}

                {/* Technician: Existing quotation status */}
                {isTechnician && isOpenForBidding && ownQuotation &&
                    ownQuotation.status !== 'Pending' && (
                        <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
                            <div className="flex items-center gap-2">
                                <BadgeCheck size={19} className="text-teal-600" />

                                <p className="text-sm font-semibold text-gray-800">
                                    Your quotation: {ownQuotation.status}
                                </p>
                            </div>

                            {ownQuotation.rejectionReason && (
                                <p className="mt-2 text-sm text-gray-600">
                                    Reason: {ownQuotation.rejectionReason}
                                </p>
                            )}
                        </div>
                    )}
            </section>

            {/* Professional centered confirmation modal */}
            {confirmation && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-950/60 p-4 backdrop-blur-sm"
                    onMouseDown={event => {
                        if (
                            event.target === event.currentTarget &&
                            modalStatus !== 'loading'
                        ) {
                            closeModal()
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="quotation-modal-title"
                        className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl animate-[modalEnter_250ms_ease-out]"
                    >
                        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
                            <div className="flex items-center gap-2">
                                <BriefcaseBusiness
                                    size={19}
                                    className="text-teal-600"
                                />

                                <span className="text-sm font-semibold text-gray-800">
                                    Quotation Review
                                </span>
                            </div>

                            {modalStatus !== 'loading' && (
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                                    aria-label="Close modal"
                                >
                                    <X size={19} />
                                </button>
                            )}
                        </div>

                        <div className="px-7 pb-7 pt-8 text-center">
                            {/* Confirmation / loading / success / error icon */}
                            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center">
                                {modalStatus === 'confirm' && (
                                    <div className={`flex h-20 w-20 items-center justify-center rounded-full ${isSelecting
                                            ? 'bg-teal-50 text-teal-600'
                                            : 'bg-red-50 text-red-600'
                                        }`}>
                                        {isSelecting
                                            ? <CheckCircle2 size={42} strokeWidth={1.7} />
                                            : <AlertTriangle size={42} strokeWidth={1.7} />
                                        }
                                    </div>
                                )}

                                {modalStatus === 'loading' && (
                                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-teal-50">
                                        <Loader2
                                            size={43}
                                            className="animate-spin text-teal-600"
                                        />
                                    </div>
                                )}

                                {modalStatus === 'success' && (
                                    <div className={`flex h-20 w-20 items-center justify-center rounded-full animate-[iconPop_450ms_ease-out] ${isSelecting
                                            ? 'bg-green-100 text-green-600'
                                            : 'bg-red-100 text-red-600'
                                        }`}>
                                        {isSelecting ? (
                                            <svg
                                                viewBox="0 0 52 52"
                                                className="h-12 w-12"
                                                fill="none"
                                            >
                                                <circle
                                                    cx="26"
                                                    cy="26"
                                                    r="23"
                                                    stroke="currentColor"
                                                    strokeWidth="3"
                                                    className="animate-[circleDraw_500ms_ease-out]"
                                                />
                                                <path
                                                    d="M14 27L22 35L39 17"
                                                    stroke="currentColor"
                                                    strokeWidth="3.5"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    className="animate-[checkDraw_450ms_250ms_ease-out_both]"
                                                    strokeDasharray="35"
                                                    strokeDashoffset="35"
                                                />
                                            </svg>
                                        ) : (
                                            <svg
                                                viewBox="0 0 52 52"
                                                className="h-12 w-12"
                                                fill="none"
                                            >
                                                <circle
                                                    cx="26"
                                                    cy="26"
                                                    r="23"
                                                    stroke="currentColor"
                                                    strokeWidth="3"
                                                    className="animate-[circleDraw_500ms_ease-out]"
                                                />
                                                <path
                                                    d="M17 17L35 35M35 17L17 35"
                                                    stroke="currentColor"
                                                    strokeWidth="3.5"
                                                    strokeLinecap="round"
                                                    className="animate-[crossDraw_450ms_250ms_ease-out_both]"
                                                    strokeDasharray="26"
                                                    strokeDashoffset="26"
                                                />
                                            </svg>
                                        )}
                                    </div>
                                )}

                                {modalStatus === 'error' && (
                                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-red-600 animate-[iconPop_350ms_ease-out]">
                                        <XCircle size={43} strokeWidth={1.7} />
                                    </div>
                                )}
                            </div>

                            <h3
                                id="quotation-modal-title"
                                className="text-xl font-bold text-gray-900"
                            >
                                {modalStatus === 'confirm' && (
                                    isSelecting
                                        ? 'Select This Technician?'
                                        : 'Reject All Quotations?'
                                )}

                                {modalStatus === 'loading' && (
                                    isSelecting
                                        ? 'Selecting Technician...'
                                        : 'Rejecting Quotations...'
                                )}

                                {modalStatus === 'success' && (
                                    isSelecting
                                        ? 'Technician Selected!'
                                        : 'Quotations Rejected'
                                )}

                                {modalStatus === 'error' && 'Action Unsuccessful'}
                            </h3>

                            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-gray-500">
                                {modalStatus === 'confirm' && (
                                    isSelecting && selectedQuotation
                                        ? `You are about to approve ${selectedQuotation.createdByName}'s quotation for ${formatCurrency(selectedQuotation.totalAmount)}. A Work Order will be created and assigned to this technician.`
                                        : 'All pending quotations will be rejected and this maintenance request will return to Submitted. This action cannot be automatically undone.'
                                )}

                                {modalStatus === 'loading' && (
                                    'Please wait while SakanFix processes your request. Do not close this window.'
                                )}

                                {modalStatus === 'success' && (
                                    isSelecting
                                        ? 'The quotation has been approved and a new Work Order has been created successfully.'
                                        : 'All pending quotations have been rejected. The maintenance request is now available for a new bidding round.'
                                )}

                                {modalStatus === 'error' && modalError}
                            </p>

                            {modalStatus === 'success' && isSelecting && selectedQuotation && (
                                <div className="mt-5 rounded-xl border border-green-100 bg-green-50 p-4 text-left">
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-xs font-medium text-green-700">
                                            Assigned Technician
                                        </span>

                                        <span className="text-sm font-semibold text-green-900">
                                            {selectedQuotation.createdByName}
                                        </span>
                                    </div>

                                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-green-100 pt-3">
                                        <span className="text-xs font-medium text-green-700">
                                            Approved Quotation
                                        </span>

                                        <span className="text-sm font-bold text-green-900">
                                            {formatCurrency(selectedQuotation.totalAmount)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {modalStatus === 'error' && (
                                <div className="mt-5 rounded-lg border border-red-100 bg-red-50 p-3 text-left text-sm text-red-700">
                                    {modalError}
                                </div>
                            )}

                            <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-center">
                                {modalStatus === 'confirm' && (
                                    <>
                                        <button
                                            type="button"
                                            onClick={closeModal}
                                            className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
                                        >
                                            Cancel
                                        </button>

                                        <button
                                            type="button"
                                            onClick={executeConfirmation}
                                            className={`flex items-center justify-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 ${isSelecting
                                                    ? 'bg-teal-600 hover:bg-teal-700'
                                                    : 'bg-red-600 hover:bg-red-700'
                                                }`}
                                        >
                                            {isSelecting
                                                ? <Check size={17} />
                                                : <XCircle size={17} />
                                            }

                                            {isSelecting
                                                ? 'Confirm Selection'
                                                : 'Reject All'
                                            }
                                        </button>
                                    </>
                                )}

                                {modalStatus === 'loading' && (
                                    <button
                                        type="button"
                                        disabled
                                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-gray-100 px-6 py-3 text-sm font-semibold text-gray-500 sm:w-auto"
                                    >
                                        <Loader2 size={17} className="animate-spin" />
                                        Processing...
                                    </button>
                                )}

                                {(modalStatus === 'success' || modalStatus === 'error') && (
                                    <button
                                        type="button"
                                        onClick={closeModal}
                                        className={`w-full rounded-xl px-6 py-3 text-sm font-semibold text-white transition sm:w-auto ${modalStatus === 'success'
                                                ? 'bg-teal-600 hover:bg-teal-700'
                                                : 'bg-gray-800 hover:bg-gray-900'
                                            }`}
                                    >
                                        {modalStatus === 'success'
                                            ? 'Done'
                                            : 'Close'
                                        }
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal animation styles */}
            <style>
                {`
                    @keyframes modalEnter {
                        from {
                            opacity: 0;
                            transform: translateY(16px) scale(0.96);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0) scale(1);
                        }
                    }

                    @keyframes iconPop {
                        0% {
                            opacity: 0;
                            transform: scale(0.5);
                        }
                        70% {
                            opacity: 1;
                            transform: scale(1.12);
                        }
                        100% {
                            transform: scale(1);
                        }
                    }

                    @keyframes circleDraw {
                        from {
                            stroke-dasharray: 145;
                            stroke-dashoffset: 145;
                        }
                        to {
                            stroke-dasharray: 145;
                            stroke-dashoffset: 0;
                        }
                    }

                    @keyframes checkDraw {
                        to {
                            stroke-dashoffset: 0;
                        }
                    }

                    @keyframes crossDraw {
                        to {
                            stroke-dashoffset: 0;
                        }
                    }
                `}
            </style>
        </>
    )
}

export default QuotationPanel
