import { useState, useEffect, useCallback } from 'react'
import toast from 'react-hot-toast'

export const downloadBlob = (blob, filename) => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export const buildListParams = ({
  page,
  limit,
  search,
  fromDate,
  toDate,
  date,
  sortBy,
  sortOrder,
  view,
} = {}) => {
  const params = {}
  if (page) params.page = page
  if (limit) params.limit = limit
  if (search) params.search = search
  if (fromDate) params.fromDate = fromDate
  if (toDate) params.toDate = toDate
  if (date) params.date = date
  if (sortBy) params.sortBy = sortBy
  if (sortOrder) params.sortOrder = sortOrder
  if (view) params.view = view
  return params
}

export const validateDateRange = (fromDate, toDate) => {
  if (fromDate && toDate && fromDate > toDate) {
    return 'From Date cannot be greater than To Date'
  }
  return null
}

export const useAutoListFilters = (fetchFn, emptyFilters) => {
  const [filters, setFilters] = useState(emptyFilters)
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search || ''), 300)
    return () => clearTimeout(timer)
  }, [filters.search])

  const runFetch = useCallback(async (nextFilters, searchValue) => {
    const dateError = validateDateRange(nextFilters.fromDate, nextFilters.toDate)
    if (dateError) {
      toast.error(dateError)
      return { ok: false, message: dateError }
    }

    setLoading(true)
    try {
      await fetchFn({
        ...nextFilters,
        search: searchValue ?? nextFilters.search ?? '',
      })
      return { ok: true }
    } finally {
      setLoading(false)
    }
  }, [fetchFn])

  useEffect(() => {
    runFetch(filters, debouncedSearch)
  }, [filters.fromDate, filters.toDate, debouncedSearch, runFetch])

  const updateFilters = (patch) => {
    setFilters((prev) => ({ ...prev, ...patch }))
  }

  return {
    filters,
    debouncedSearch,
    loading,
    setLoading,
    updateFilters,
    runFetch,
  }
}
