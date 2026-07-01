const expenseService = require('../services/expenseService')
const settingsService = require('../services/settingsService')
const { asyncHandler } = require('../utils/helpers')
const { parseListQuery, validateDateRange, formatDateRangeLabel } = require('../utils/listQuery')
const { generateReportPdf, formatCurrency } = require('../utils/pdfReport')

const list = asyncHandler(async (req, res) => {
  const data = await expenseService.listExpenses(req.query)
  res.status(200).json({ success: true, data })
})

const getOne = asyncHandler(async (req, res) => {
  const data = await expenseService.getExpenseById(req.params.id)
  if (!data) return res.status(404).json({ success: false, message: 'Expense not found' })
  res.status(200).json({ success: true, data })
})

const create = asyncHandler(async (req, res) => {
  const data = await expenseService.createExpense(req.body, req.user.id)
  res.status(201).json({ success: true, data })
})

const update = asyncHandler(async (req, res) => {
  const data = await expenseService.updateExpense(req.params.id, req.body)
  if (!data) return res.status(404).json({ success: false, message: 'Expense not found' })
  res.status(200).json({ success: true, data })
})

const remove = asyncHandler(async (req, res) => {
  const ok = await expenseService.deleteExpense(req.params.id)
  if (!ok) return res.status(404).json({ success: false, message: 'Expense not found' })
  res.status(200).json({ success: true, data: { deleted: true } })
})

const downloadPdf = asyncHandler(async (req, res) => {
  const params = parseListQuery(req.query)
  validateDateRange(params.fromDate, params.toDate)

  const [{ list, total, totalAmount }, settings] = await Promise.all([
    expenseService.listExpensesForExport(req.query),
    settingsService.getSettings(),
  ])

  const pdfBuffer = await generateReportPdf({
    companyName: settings.hotelName,
    title: 'Expense Report',
    dateRangeLabel: formatDateRangeLabel(params.fromDate, params.toDate),
    columns: [
      { key: 'serial', label: 'Serial No', width: 45 },
      { key: 'date', label: 'Date', width: 70 },
      { key: 'description', label: 'Description', width: 150 },
      { key: 'category', label: 'Category', width: 80 },
      { key: 'amount', label: 'Amount', width: 70 },
      { key: 'createdBy', label: 'Created By', width: 80 },
    ],
    rows: list.map((row, index) => ({
      serial: index + 1,
      date: row.date || '—',
      description: row.description || '—',
      category: row.type || '—',
      amount: formatCurrency(row.amount),
      createdBy: row.createdBy || '—',
    })),
    totalRecords: total,
    totalAmount,
  })

  const filename = `expense-report-${new Date().toISOString().split('T')[0]}.pdf`
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename=${filename}`)
  res.send(pdfBuffer)
})

module.exports = {
  list,
  getOne,
  create,
  update,
  remove,
  downloadPdf,
}
