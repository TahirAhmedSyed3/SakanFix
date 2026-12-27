
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
    Building2,
    Plus,
    Search,
    RefreshCw,
    X,
    Loader2,
    MapPin,
} from 'lucide-react'
import axios from 'axios'

import unitService from '../services/unitService'
import type { Unit, CreateUnitRequest } from '../services/unitService'
import propertyService from '../services/propertyService'
import type { Property } from '../services/propertyService'

const initialForm: CreateUnitRequest = {
    propertyId: 0,
    unitNumber: '',
    floor: '',
    unitType: '',
    area: 0,
    status: 'Vacant',
}

function Units() {
    const [units, setUnits] = useState<Unit[]>([])
    const [properties, setProperties] = useState<Property[]>([])

    const [isLoading, setIsLoading] = useState(true)
    const [isRefreshing, setIsRefreshing] = useState(false)
    const [isCreating, setIsCreating] = useState(false)

    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState<string | null>(null)
    const [formError, setFormError] = useState<string | null>(null)

    const [search, setSearch] = useState('')
    const [propertyFilter, setPropertyFilter] = useState('All')
    const [statusFilter, setStatusFilter] = useState('All')

    const [isModalOpen, setIsModalOpen] = useState(false)
    const [form, setForm] = useState<CreateUnitRequest>(initialForm)

    // Load units and properties
    const fetchData = async (refresh = false) => {
        try {
            if (refresh) {
                setIsRefreshing(true)
            } else {
                setIsLoading(true)
            }

            setError(null)

            const [unitData, propertyData] = await Promise.all([
                unitService.getAll(),
                propertyService.getAll(),
            ])

            setUnits(unitData)
            setProperties(propertyData)
        } catch (err) {
            console.error('Failed to load units:', err)
            setError('Unable to load units. Please try again.')
        } finally {
            setIsLoading(false)
            setIsRefreshing(false)
        }
    }

    useEffect(() => {
        void fetchData()
    }, [])

    // Find the property associated with a unit
    const getProperty = (propertyId: number) =>
        properties.find((property) => property.id === propertyId)

    // Filter units
    const filteredUnits = useMemo(() => {
        return units.filter((unit) => {
            const property = properties.find(
                (item) => item.id === unit.propertyId
            )

            const searchTerm = search.toLowerCase()

            const matchesSearch = [
                unit.unitNumber,
                unit.unitType,
                String(unit.floor),
                property?.name ?? '',
                property?.city ?? '',
            ].some((value) => value.toLowerCase().includes(searchTerm))

            const matchesProperty =
                propertyFilter === 'All' ||
                unit.propertyId === Number(propertyFilter)

            const matchesStatus =
                statusFilter === 'All' ||
                unit.status.toLowerCase() === statusFilter.toLowerCase()

            return matchesSearch && matchesProperty && matchesStatus
        })
    }, [units, properties, search, propertyFilter, statusFilter])

    // Update form values
    const handleChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
    ) => {
        const { name, value } = event.target

        setForm((current) => ({
            ...current,
            [name]: name === 'propertyId'
                ? Number(value)
                : name === 'area'
                    ? Number(value)
                    : value,
        }))
    }

    // Create a unit
    const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault()
        setFormError(null)
        setSuccess(null)

        const unitData: CreateUnitRequest = {
            ...form,
            unitNumber: form.unitNumber.trim(),
            floor: form.floor.trim(),
            unitType: form.unitType.trim(),
        }

        if (
            !unitData.propertyId ||
            !unitData.unitNumber ||
            !unitData.floor ||
            !unitData.unitType ||
            unitData.area <= 0 ||
            !unitData.status
        ) {
            setFormError('Please complete all fields with valid values.')
            return
        }

        try {
            setIsCreating(true)

            await unitService.create(unitData)

            setIsModalOpen(false)
            setForm(initialForm)
            setSuccess('Unit created successfully.')

            await fetchData(true)
        } catch (err) {
            console.error('Failed to create unit:', err)

            if (axios.isAxiosError(err)) {
                const message =
                    err.response?.data?.message ||
                    err.response?.data?.title

                setFormError(
                    message || 'Unable to create unit. Please try again.'
                )
            } else {
                setFormError('Something went wrong. Please try again.')
            }
        } finally {
            setIsCreating(false)
        }
    }

    const closeModal = () => {
        if (isCreating) return

        setIsModalOpen(false)
        setForm(initialForm)
        setFormError(null)
    }

    const vacantCount = units.filter(
        (unit) => unit.status.toLowerCase() === 'vacant'
    ).length

    const occupiedCount = units.filter(
        (unit) => unit.status.toLowerCase() === 'occupied'
    ).length

    return (
        <div className="space-y-6">

            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Units
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Manage individual units across your properties.
                    </p>
                </div>

                <button
                    onClick={() => {
                        setFormError(null)
                        setSuccess(null)
                        setIsModalOpen(true)
                    }}
                    disabled={properties.length === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Plus size={18} />
                    Add Unit
                </button>
            </div>

            {/* Summary cards */}
            <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Total Units</p>
                    <p className="mt-3 text-2xl font-bold text-slate-900">
                        {units.length}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Vacant Units</p>
                    <p className="mt-3 text-2xl font-bold text-emerald-600">
                        {vacantCount}
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                    <p className="text-sm text-slate-500">Occupied Units</p>
                    <p className="mt-3 text-2xl font-bold text-blue-600">
                        {occupiedCount}
                    </p>
                </div>
            </div>

            {/* Success message */}
            {success && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                    {success}
                </div>
            )}

            {/* Search and filters */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 lg:flex-row">
                <div className="relative flex-1">
                    <Search
                        size={18}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search units or properties..."
                        className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-teal-500"
                    />
                </div>

                <select
                    value={propertyFilter}
                    onChange={(event) => setPropertyFilter(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-teal-500"
                >
                    <option value="All">All properties</option>
                    {properties.map((property) => (
                        <option key={property.id} value={property.id}>
                            {property.name}
                        </option>
                    ))}
                </select>

                <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-teal-500"
                >
                    <option value="All">All statuses</option>
                    <option value="Vacant">Vacant</option>
                    <option value="Occupied">Occupied</option>
                    <option value="Maintenance">Maintenance</option>
                </select>

                <button
                    onClick={() => void fetchData(true)}
                    disabled={isRefreshing}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                    <RefreshCw
                        size={16}
                        className={isRefreshing ? 'animate-spin' : ''}
                    />
                    Refresh
                </button>
            </div>

            {/* Loading */}
            {isLoading && (
                <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
                    <Loader2 size={25} className="animate-spin text-teal-600" />
                    <span className="ml-3 text-sm text-slate-500">
                        Loading units...
                    </span>
                </div>
            )}

            {/* Error */}
            {!isLoading && error && (
                <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                    <p>{error}</p>
                    <button
                        onClick={() => void fetchData()}
                        className="mt-3 font-semibold underline"
                    >
                        Try again
                    </button>
                </div>
            )}

            {/* Units table */}
            {!isLoading && !error && (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-100 px-5 py-4">
                        <h2 className="font-semibold text-slate-900">
                            All Units
                        </h2>
                        <p className="mt-1 text-xs text-slate-500">
                            {filteredUnits.length} units found
                        </p>
                    </div>

                    {filteredUnits.length === 0 ? (
                        <div className="px-5 py-16 text-center">
                            <Building2
                                size={35}
                                className="mx-auto text-slate-300"
                            />
                            <h3 className="mt-4 font-semibold text-slate-800">
                                No units found
                            </h3>
                            <p className="mt-1 text-sm text-slate-500">
                                Try changing your filters or add a new unit.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[750px] text-left">
                                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-4 font-semibold">Unit</th>
                                        <th className="px-5 py-4 font-semibold">Property</th>
                                        <th className="px-5 py-4 font-semibold">Floor</th>
                                        <th className="px-5 py-4 font-semibold">Type</th>
                                        <th className="px-5 py-4 font-semibold">Area</th>
                                        <th className="px-5 py-4 font-semibold">Status</th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {filteredUnits.map((unit) => {
                                        const property = getProperty(unit.propertyId)

                                        return (
                                            <tr key={unit.id} className="transition hover:bg-slate-50">
                                                <td className="px-5 py-4">
                                                    <p className="font-semibold text-slate-800">
                                                        Unit {unit.unitNumber}
                                                    </p>
                                                    <p className="mt-1 text-xs text-slate-400">
                                                        ID: #{unit.id}
                                                    </p>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-2">
                                                        <Building2 size={17} className="text-teal-600" />
                                                        <div>
                                                            <p className="text-sm font-medium text-slate-700">
                                                                {property?.name ?? `Property #${unit.propertyId}`}
                                                            </p>
                                                            {property && (
                                                                <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                                                                    <MapPin size={12} />
                                                                    {property.city}
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-600">
                                                    {unit.floor}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-600">
                                                    {unit.unitType}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-600">
                                                    {unit.area} m²
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                                        unit.status.toLowerCase() === 'vacant'
                                                            ? 'bg-emerald-50 text-emerald-700'
                                                            : unit.status.toLowerCase() === 'occupied'
                                                                ? 'bg-blue-50 text-blue-700'
                                                                : 'bg-amber-50 text-amber-700'
                                                    }`}>
                                                        {unit.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* Add Unit Modal */}
            {isModalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeModal()
                    }}
                >
                    <div className="my-auto w-full max-w-lg rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Add New Unit
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Add a unit to one of your properties.
                                </p>
                            </div>

                            <button
                                onClick={closeModal}
                                disabled={isCreating}
                                aria-label="Close modal"
                                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleCreate} className="space-y-5 p-6">
                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Property
                                </label>
                                <select
                                    name="propertyId"
                                    value={form.propertyId}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500"
                                >
                                    <option value={0} disabled>
                                        Select a property
                                    </option>
                                    {properties.map((property) => (
                                        <option key={property.id} value={property.id}>
                                            {property.name} — {property.city}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Unit Number
                                </label>
                                <input
                                    name="unitNumber"
                                    value={form.unitNumber}
                                    onChange={handleChange}
                                    placeholder="e.g. 101"
                                    required
                                    maxLength={50}
                                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Floor
                                    </label>
                                    <input
                                        name="floor"
                                        value={form.floor}
                                        onChange={handleChange}
                                        placeholder="e.g. Ground"
                                        required
                                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                                    />
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium text-slate-700">
                                        Area (m²)
                                    </label>
                                    <input
                                        name="area"
                                        type="number"
                                        min="0.01"
                                        step="0.01"
                                        value={form.area || ''}
                                        onChange={handleChange}
                                        placeholder="e.g. 120.5"
                                        required
                                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-teal-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Unit Type
                                </label>
                                <select
                                    name="unitType"
                                    value={form.unitType}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500"
                                >
                                    <option value="">Select unit type</option>
                                    <option value="Apartment">Apartment</option>
                                    <option value="Villa">Villa</option>
                                    <option value="Office">Office</option>
                                    <option value="Shop">Shop</option>
                                    <option value="Studio">Studio</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium text-slate-700">
                                    Status
                                </label>
                                <select
                                    name="status"
                                    value={form.status}
                                    onChange={handleChange}
                                    required
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-teal-500"
                                >
                                    <option value="Vacant">Vacant</option>
                                    <option value="Occupied">Occupied</option>
                                    <option value="Maintenance">Maintenance</option>
                                </select>
                            </div>

                            {formError && (
                                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                                    {formError}
                                </div>
                            )}

                            <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={closeModal}
                                    disabled={isCreating}
                                    className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={isCreating}
                                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
                                >
                                    {isCreating && (
                                        <Loader2 size={17} className="animate-spin" />
                                    )}
                                    {isCreating ? 'Creating...' : 'Create Unit'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    )
}

export default Units
