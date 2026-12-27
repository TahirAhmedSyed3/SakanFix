
import { useCallback, useEffect, useState } from 'react'
import {
    Users,
    Wrench,
    Save,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    UserRound,
    Mail,
    Search,
} from 'lucide-react'

import technicianService, {
    TECHNICIAN_SPECIALIZATIONS,
    type Technician,
} from '../services/technicianService'

type TechnicianState = Technician & {
    specializations: string[]
    saving: boolean
    saved: boolean
    error: string
}

function Technicians() {
    const [technicians, setTechnicians] = useState<TechnicianState[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [pageError, setPageError] = useState('')
    const [searchTerm, setSearchTerm] = useState('')

    const loadTechnicians = useCallback(async () => {
        setIsLoading(true)
        setPageError('')

        try {
            const result = await technicianService.getAll()

            const technicianStates = await Promise.all(
                result.map(async (technician) => {
                    try {
                        const specializations =
                            await technicianService.getSpecializations(
                                technician.organizationMemberId
                            )

                        return {
                            ...technician,
                            specializations,
                            saving: false,
                            saved: false,
                            error: '',
                        }
                    } catch {
                        return {
                            ...technician,
                            specializations: [],
                            saving: false,
                            saved: false,
                            error: 'Could not load specializations.',
                        }
                    }
                })
            )

            setTechnicians(technicianStates)
        } catch (error: any) {
            setPageError(
                error.response?.data?.message ||
                'Unable to load technicians. Please try again.'
            )
        } finally {
            setIsLoading(false)
        }
    }, [])

    useEffect(() => {
        void loadTechnicians()
    }, [loadTechnicians])

    const toggleSpecialization = (
        technicianId: number,
        specialization: string
    ) => {
        setTechnicians((current) =>
            current.map((technician) => {
                if (technician.organizationMemberId !== technicianId) {
                    return technician
                }

                const exists = technician.specializations.includes(
                    specialization
                )

                return {
                    ...technician,
                    specializations: exists
                        ? technician.specializations.filter(
                            (item) => item !== specialization
                        )
                        : [...technician.specializations, specialization],
                    saved: false,
                    error: '',
                }
            })
        )
    }

    const saveSpecializations = async (technicianId: number) => {
        const technician = technicians.find(
            (item) => item.organizationMemberId === technicianId
        )

        if (!technician) return

        setTechnicians((current) =>
            current.map((item) =>
                item.organizationMemberId === technicianId
                    ? { ...item, saving: true, saved: false, error: '' }
                    : item
            )
        )

        try {
            const savedSpecializations =
                await technicianService.updateSpecializations(
                    technicianId,
                    technician.specializations
                )

            setTechnicians((current) =>
                current.map((item) =>
                    item.organizationMemberId === technicianId
                        ? {
                            ...item,
                            specializations: savedSpecializations,
                            saving: false,
                            saved: true,
                            error: '',
                        }
                        : item
                )
            )
        } catch (error: any) {
            setTechnicians((current) =>
                current.map((item) =>
                    item.organizationMemberId === technicianId
                        ? {
                            ...item,
                            saving: false,
                            saved: false,
                            error:
                                error.response?.data?.message ||
                                'Failed to save specializations.',
                        }
                        : item
                )
            )
        }
    }

    const filteredTechnicians = technicians.filter((technician) => {
        const search = searchTerm.toLowerCase()

        return (
            technician.fullName.toLowerCase().includes(search) ||
            technician.email.toLowerCase().includes(search)
        )
    })

    const assignedCount = technicians.filter(
        (technician) => technician.specializations.length > 0
    ).length

    return (
        <div className="space-y-8">
            {/* Page heading */}
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                    <div className="mb-2 flex items-center gap-2 text-sm font-medium text-teal-700">
                        <Users size={16} />
                        Team Management
                    </div>

                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                        Technicians
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Manage technician skills and maintenance categories
                        within your organization.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() => void loadTechnicians()}
                    disabled={isLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={isLoading ? 'animate-spin' : ''}
                    />
                    Refresh
                </button>
            </div>

            {/* Summary cards */}
            <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                Total Technicians
                            </p>
                            <p className="mt-2 text-3xl font-bold text-slate-900">
                                {technicians.length}
                            </p>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                            <Users size={23} />
                        </div>
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-sm font-medium text-slate-500">
                                With Specializations
                            </p>
                            <p className="mt-2 text-3xl font-bold text-slate-900">
                                {assignedCount}
                            </p>
                        </div>
                        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                            <Wrench size={23} />
                        </div>
                    </div>
                </div>
            </div>

            {/* Search */}
            <div className="relative max-w-md">
                <Search
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                    type="text"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search technicians..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
            </div>

            {/* Page error */}
            {pageError && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <AlertCircle size={19} className="mt-0.5 shrink-0" />
                    {pageError}
                </div>
            )}

            {/* Loading */}
            {isLoading && (
                <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
                    <div className="text-center">
                        <RefreshCw
                            size={28}
                            className="mx-auto animate-spin text-teal-600"
                        />
                        <p className="mt-3 text-sm text-slate-500">
                            Loading technicians...
                        </p>
                    </div>
                </div>
            )}

            {/* Empty state */}
            {!isLoading && !pageError && technicians.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                    <Users size={36} className="mx-auto text-slate-300" />
                    <h3 className="mt-4 text-lg font-semibold text-slate-800">
                        No technicians found
                    </h3>
                    <p className="mt-2 text-sm text-slate-500">
                        Active technicians in this organization will appear here.
                    </p>
                </div>
            )}

            {/* Technician cards */}
            {!isLoading && filteredTechnicians.length > 0 && (
                <div className="grid gap-6 xl:grid-cols-2">
                    {filteredTechnicians.map((technician) => (
                        <div
                            key={technician.organizationMemberId}
                            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
                        >
                            {/* Technician information */}
                            <div className="flex items-center gap-4 border-b border-slate-100 p-5">
                                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                                    <UserRound size={24} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <h3 className="truncate font-semibold text-slate-900">
                                        {technician.fullName}
                                    </h3>
                                    <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-slate-500">
                                        <Mail size={13} />
                                        {technician.email}
                                    </p>
                                </div>

                                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                                    Technician
                                </span>
                            </div>

                            {/* Specialization selection */}
                            <div className="p-5">
                                <div className="mb-4 flex items-center justify-between">
                                    <div>
                                        <h4 className="text-sm font-semibold text-slate-800">
                                            Specializations
                                        </h4>
                                        <p className="mt-1 text-xs text-slate-500">
                                            Select all applicable categories.
                                        </p>
                                    </div>

                                    <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">
                                        {technician.specializations.length} selected
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                                    {TECHNICIAN_SPECIALIZATIONS.map(
                                        (specialization) => {
                                            const checked =
                                                technician.specializations.includes(
                                                    specialization
                                                )

                                            return (
                                                <label
                                                    key={specialization}
                                                    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm transition ${checked
                                                            ? 'border-teal-300 bg-teal-50 text-teal-800'
                                                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                                                        }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={() =>
                                                            toggleSpecialization(
                                                                technician.organizationMemberId,
                                                                specialization
                                                            )
                                                        }
                                                        className="h-4 w-4 rounded border-slate-300 accent-teal-600"
                                                    />
                                                    <span className="font-medium">
                                                        {specialization}
                                                    </span>
                                                </label>
                                            )
                                        }
                                    )}
                                </div>

                                {/* Error feedback */}
                                {technician.error && (
                                    <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-xs text-red-700">
                                        <AlertCircle size={15} />
                                        {technician.error}
                                    </div>
                                )}

                                {/* Save feedback and button */}
                                <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                                    <div className="text-xs">
                                        {technician.saved ? (
                                            <span className="flex items-center gap-1.5 font-medium text-emerald-600">
                                                <CheckCircle2 size={15} />
                                                Changes saved
                                            </span>
                                        ) : (
                                            <span className="text-slate-400">
                                                Save your category assignments
                                            </span>
                                        )}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            void saveSpecializations(
                                                technician.organizationMemberId
                                            )
                                        }
                                        disabled={technician.saving || technician.saved}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {technician.saving ? (
                                            <RefreshCw
                                                size={16}
                                                className="animate-spin"
                                            />
                                        ) : technician.saved ? (
                                            <CheckCircle2 size={16} />
                                        ) : (
                                            <Save size={16} />
                                        )}

                                        {technician.saving
                                            ? 'Saving...'
                                            : technician.saved
                                                ? 'Saved'
                                                : 'Save Changes'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {!isLoading &&
                technicians.length > 0 &&
                filteredTechnicians.length === 0 && (
                    <div className="rounded-2xl border border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
                        No technicians match your search.
                    </div>
                )}
        </div>
    )
}

export default Technicians
