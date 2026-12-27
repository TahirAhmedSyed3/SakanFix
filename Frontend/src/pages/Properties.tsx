
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Search,
  Building2,
  RefreshCw,
  Plus,
  X,
  MapPin,
  Loader2,
} from 'lucide-react'
import axios from 'axios'

import propertyService from '../services/propertyService'
import type {
  Property,
  CreatePropertyRequest,
} from '../services/propertyService'

const initialForm: CreatePropertyRequest = {
  name: '',
  address: '',
  city: '',
  propertyType: '',
}

function Properties() {
  const [properties, setProperties] = useState<Property[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isCreating, setIsCreating] = useState(false)

  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [form, setForm] = useState<CreatePropertyRequest>(initialForm)
  const [formError, setFormError] = useState<string | null>(null)

  // Fetch properties from the backend
  const fetchProperties = async (showRefreshing = false) => {
    try {
      if (showRefreshing) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }

      setError(null)

      const data = await propertyService.getAll()
      setProperties(data)
    } catch (err) {
      console.error('Failed to fetch properties:', err)
      setError('Unable to load properties. Please try again.')
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    void fetchProperties()
  }, [])

  // Search and status filtering
  const filteredProperties = useMemo(() => {
    return properties.filter((property) => {
      const searchTerm = search.toLowerCase()

      const matchesSearch = [
        property.name,
        property.address,
        property.city,
        property.propertyType,
      ].some((value) => value.toLowerCase().includes(searchTerm))

      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Active' && property.isActive) ||
        (statusFilter === 'Inactive' && !property.isActive)

      return matchesSearch && matchesStatus
    })
  }, [properties, search, statusFilter])

  // Update form fields
  const handleInputChange = (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { name, value } = event.target

    setForm((current) => ({
      ...current,
      [name]: value,
    }))
  }

  // Create a new property
  const handleCreateProperty = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    setFormError(null)
    setSuccess(null)

    const propertyData: CreatePropertyRequest = {
      name: form.name.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      propertyType: form.propertyType.trim(),
    }

    if (
      !propertyData.name ||
      !propertyData.address ||
      !propertyData.city ||
      !propertyData.propertyType
    ) {
      setFormError('Please complete all fields.')
      return
    }

    try {
      setIsCreating(true)

      await propertyService.create(propertyData)

      setIsModalOpen(false)
      setForm(initialForm)
      setSuccess('Property created successfully.')

      await fetchProperties()
    } catch (err) {
      console.error('Failed to create property:', err)

      if (axios.isAxiosError(err)) {
        const responseMessage =
          err.response?.data?.message ||
          err.response?.data?.title

        setFormError(
          responseMessage || 'Unable to create property. Please try again.'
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

  return (
    <div className="space-y-6">

      {/* Page heading */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Properties
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your organization's properties and buildings.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError(null)
            setSuccess(null)
            setIsModalOpen(true)
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700"
        >
          <Plus size={18} />
          Add Property
        </button>
      </div>

      {/* Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total Properties</p>
            <Building2 className="text-teal-600" size={20} />
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {properties.length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Active Properties</p>
          <p className="mt-3 text-2xl font-bold text-emerald-600">
            {properties.filter((property) => property.isActive).length}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Inactive Properties</p>
          <p className="mt-3 text-2xl font-bold text-slate-500">
            {properties.filter((property) => !property.isActive).length}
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
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search properties..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-4 text-sm outline-none transition focus:border-teal-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-700 outline-none focus:border-teal-500"
        >
          <option value="All">All statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>

        <button
          onClick={() => void fetchProperties(true)}
          disabled={isRefreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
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
          <Loader2 className="animate-spin text-teal-600" size={25} />
          <span className="ml-3 text-sm text-slate-500">
            Loading properties...
          </span>
        </div>
      )}

      {/* Error */}
      {!isLoading && error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p>{error}</p>
          <button
            onClick={() => void fetchProperties()}
            className="mt-3 font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Properties table */}
      {!isLoading && !error && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="font-semibold text-slate-900">
                All Properties
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {filteredProperties.length} properties found
              </p>
            </div>
          </div>

          {filteredProperties.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <Building2
                size={35}
                className="mx-auto text-slate-300"
              />
              <h3 className="mt-4 font-semibold text-slate-800">
                No properties found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Try changing your search or add a new property.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      Property
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Location
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Type
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Status
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredProperties.map((property) => (
                    <tr
                      key={property.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                            <Building2 size={19} />
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800">
                              {property.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-400">
                              ID: #{property.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 text-sm text-slate-600">
                          <MapPin
                            size={15}
                            className="shrink-0 text-slate-400"
                          />
                          <div>
                            <p>{property.address}</p>
                            <p className="mt-1 text-xs text-slate-400">
                              {property.city}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-600">
                        {property.propertyType}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                            property.isActive
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {property.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Add Property Modal */}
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
                  Add New Property
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Enter the details of your property.
                </p>
              </div>

              <button
                onClick={closeModal}
                disabled={isCreating}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleCreateProperty}
              className="space-y-5 p-6"
            >
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Property Name
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Al Rawdah Residence"
                  required
                  maxLength={150}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Address
                </label>
                <input
                  name="address"
                  value={form.address}
                  onChange={handleInputChange}
                  placeholder="e.g. Prince Sultan Road"
                  required
                  maxLength={250}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  City
                </label>
                <input
                  name="city"
                  value={form.city}
                  onChange={handleInputChange}
                  placeholder="e.g. Jeddah"
                  required
                  maxLength={100}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700">
                  Property Type
                </label>
                <input
                  name="propertyType"
                  value={form.propertyType}
                  onChange={handleInputChange}
                  placeholder="e.g. Residential Building"
                  required
                  maxLength={100}
                  className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
                />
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
                  className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isCreating}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isCreating && (
                    <Loader2 size={17} className="animate-spin" />
                  )}
                  {isCreating ? 'Creating...' : 'Create Property'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Properties
