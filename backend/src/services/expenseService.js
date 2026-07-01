const { query } = require('../config/db')
const { mapExpenseFromFrontend, formatDateOnly } = require('../utils/helpers')
const { parseListQuery, validateDateRange, buildPaginatedResult } = require('../utils/listQuery')
const { validateExpensePayload } = require('../utils/validators')

const EXPENSE_SORT_COLUMNS = {
  date: 'e.expense_date',
  amount: 'e.amount',
  category: 'e.category',
  description: 'e.notes',
  type: 'e.category',
}

const mapExpenseRow = (row) => ({
  id: row.id,
  type: row.category || row.expense_name || 'miscellaneous',
  date: formatDateOnly(row.expense_date),
  amount: Number(row.amount) || 0,
  description: row.notes || row.expense_name || '',
  receipt: row.receipt_url || null,
  createdBy: row.created_by_name || row.created_by || null,
  createdAt: row.created_at,
})

const buildExpenseFilters = ({ search, fromDate, toDate, date } = {}) => {
  const clauses = ['1=1']
  const params = []

  if (date) {
    clauses.push('e.expense_date = ?')
    params.push(date)
  }
  if (fromDate) {
    clauses.push('e.expense_date >= ?')
    params.push(fromDate)
  }
  if (toDate) {
    clauses.push('e.expense_date <= ?')
    params.push(toDate)
  }
  if (search) {
    clauses.push('(e.category LIKE ? OR e.expense_name LIKE ? OR e.notes LIKE ? OR a.name LIKE ? OR CAST(e.amount AS CHAR) LIKE ?)')
    const q = `%${search}%`
    params.push(q, q, q, q, q)
  }

  return { whereSql: clauses.join(' AND '), params }
}

const listExpenses = async (queryParams = {}) => {
  const params = parseListQuery(queryParams)
  validateDateRange(params.fromDate, params.toDate)

  const { whereSql, params: filterParams } = buildExpenseFilters(params)
  const sortColumn = EXPENSE_SORT_COLUMNS[params.sortBy] || EXPENSE_SORT_COLUMNS.date
  const offset = (params.page - 1) * params.limit

  const fromSql = `
    FROM expenses e
    LEFT JOIN admins a ON a.id = e.created_by
    WHERE ${whereSql}
  `

  const [[countRow]] = await query(
    `SELECT COUNT(*) AS total, COALESCE(SUM(e.amount), 0) AS totalAmount ${fromSql}`,
    filterParams,
  )

  const [rows] = await query(
    `SELECT e.*, a.name AS created_by_name ${fromSql}
     ORDER BY ${sortColumn} ${params.sortOrder}, e.created_at ${params.sortOrder}
     LIMIT ? OFFSET ?`,
    [...filterParams, params.limit, offset],
  )

  return buildPaginatedResult({
    list: rows.map(mapExpenseRow),
    total: Number(countRow.total) || 0,
    totalAmount: Number(countRow.totalAmount) || 0,
    page: params.page,
    limit: params.limit,
  })
}

const listExpensesForExport = async (queryParams = {}) => {
  const params = parseListQuery({ ...queryParams, page: 1, limit: 500 })
  validateDateRange(params.fromDate, params.toDate)

  const { whereSql, params: filterParams } = buildExpenseFilters(params)
  const sortColumn = EXPENSE_SORT_COLUMNS[params.sortBy] || EXPENSE_SORT_COLUMNS.date

  const [rows] = await query(
    `SELECT e.*, a.name AS created_by_name
     FROM expenses e
     LEFT JOIN admins a ON a.id = e.created_by
     WHERE ${whereSql}
     ORDER BY ${sortColumn} ${params.sortOrder}, e.created_at ${params.sortOrder}`,
    filterParams,
  )

  const totalAmount = rows.reduce((sum, row) => sum + (Number(row.amount) || 0), 0)

  return {
    list: rows.map(mapExpenseRow),
    total: rows.length,
    totalAmount,
  }
}

const getExpenseById = async (id) => {
  const [rows] = await query(
    `SELECT e.*, a.name AS created_by_name
     FROM expenses e
     LEFT JOIN admins a ON a.id = e.created_by
     WHERE e.id = ?`,
    [id],
  )
  return rows[0] ? mapExpenseRow(rows[0]) : null
}

const createExpense = async (body, createdBy) => {
  validateExpensePayload(body)
  const data = mapExpenseFromFrontend(body)
  const { generateId } = require('../utils/helpers')
  const id = generateId('exp')
  await query(
    `INSERT INTO expenses (id, expense_name, category, amount, expense_date, notes, receipt_url, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, data.expense_name, data.category, data.amount, data.expense_date, data.notes, data.receipt_url, createdBy],
  )
  return getExpenseById(id)
}

const updateExpense = async (id, body) => {
  const existing = await getExpenseById(id)
  if (!existing) return null
  validateExpensePayload(body, { existingReceipt: existing.receipt })
  const data = mapExpenseFromFrontend(body)
  await query(
    `UPDATE expenses SET expense_name=?, category=?, amount=?, expense_date=?, notes=?, receipt_url=? WHERE id=?`,
    [data.expense_name, data.category, data.amount, data.expense_date, data.notes, data.receipt_url, id],
  )
  return getExpenseById(id)
}

const deleteExpense = async (id) => {
  const [result] = await query('DELETE FROM expenses WHERE id = ?', [id])
  return result.affectedRows > 0
}

const getTotalExpenses = async () => {
  const [rows] = await query('SELECT COALESCE(SUM(amount), 0) AS total FROM expenses')
  return Number(rows[0].total)
}

module.exports = {
  listExpenses,
  listExpensesForExport,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  getTotalExpenses,
  mapExpenseRow,
}
