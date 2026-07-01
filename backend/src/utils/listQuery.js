const { formatDateOnly } = require('./helpers')

const parseListQuery = (query = {}) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1)
  const limit = Math.min(500, Math.max(1, parseInt(query.limit, 10) || 50))
  const sortOrder = String(query.sortOrder || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC'

  return {
    search: String(query.search || '').trim(),
    fromDate: formatDateOnly(query.fromDate) || null,
    toDate: formatDateOnly(query.toDate) || null,
    date: formatDateOnly(query.date) || null,
    page,
    limit,
    sortBy: String(query.sortBy || 'date').trim(),
    sortOrder,
    view: query.view === 'month' ? 'month' : 'day',
  }
}

const validateDateRange = (fromDate, toDate) => {
  if (fromDate && toDate && fromDate > toDate) {
    const err = new Error('From Date cannot be greater than To Date')
    err.status = 400
    throw err
  }
}

const formatDateRangeLabel = (fromDate, toDate) => {
  if (fromDate && toDate) return `${fromDate} to ${toDate}`
  if (fromDate) return `From ${fromDate}`
  if (toDate) return `Up to ${toDate}`
  return 'All records'
}

const buildPaginatedResult = ({ list, total, totalAmount, page, limit }) => ({
  list,
  total,
  totalAmount: Number(totalAmount) || 0,
  page,
  limit,
  totalPages: Math.max(1, Math.ceil(total / limit)),
})

module.exports = {
  parseListQuery,
  validateDateRange,
  formatDateRangeLabel,
  buildPaginatedResult,
}
