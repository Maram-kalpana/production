const PDFDocument = require('pdfkit')

const formatCurrency = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
    .format(Number(amount) || 0)

const generateReportPdf = ({
  companyName,
  title,
  dateRangeLabel,
  columns,
  rows,
  totalRecords,
  totalAmount,
}) => new Promise((resolve, reject) => {
  const doc = new PDFDocument({ margin: 40, size: 'A4' })
  const chunks = []

  doc.on('data', (chunk) => chunks.push(chunk))
  doc.on('end', () => resolve(Buffer.concat(chunks)))
  doc.on('error', reject)

  if (companyName) {
    doc.fontSize(16).fillColor('#0f172a').text(companyName, { align: 'center' })
    doc.moveDown(0.4)
  }

  doc.fontSize(14).text(title, { align: 'center' })
  doc.moveDown(0.5)
  doc.fontSize(10).fillColor('#475569')
  doc.text(`Generated: ${new Date().toLocaleString('en-IN')}`, { align: 'center' })
  doc.text(`Applied Date Range: ${dateRangeLabel}`, { align: 'center' })
  doc.moveDown(1)

  const tableTop = doc.y
  const colWidths = columns.map((col) => col.width)
  const rowHeight = 22
  let y = tableTop

  const drawRow = (values, isHeader = false) => {
    let x = doc.page.margins.left
    values.forEach((value, index) => {
      doc
        .font(isHeader ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(isHeader ? 9 : 8)
        .fillColor(isHeader ? '#0f172a' : '#334155')
        .text(String(value ?? '—'), x + 2, y + 6, {
          width: colWidths[index] - 4,
          height: rowHeight,
          ellipsis: true,
        })
      x += colWidths[index]
    })
    y += rowHeight
    if (y > doc.page.height - 80) {
      doc.addPage()
      y = doc.page.margins.top
    }
  }

  drawRow(columns.map((col) => col.label), true)

  rows.forEach((row) => {
    drawRow(columns.map((col) => row[col.key]))
  })

  doc.moveDown(1)
  doc.font('Helvetica-Bold').fontSize(10).fillColor('#0f172a')
  doc.text(`Total Records: ${totalRecords}`)
  doc.text(`Total Amount: ${formatCurrency(totalAmount)}`)

  doc.end()
})

module.exports = {
  generateReportPdf,
  formatCurrency,
}
