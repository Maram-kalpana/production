const MOBILE_REGEX = /^\d{10}$/
const AADHAAR_REGEX = /^\d{12}$/
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/

const validationError = (message) => Object.assign(new Error(message), { status: 400 })

const sanitizeDigits = (value) => String(value ?? '').replace(/\D/g, '')

const sanitizePan = (value) => String(value ?? '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase()

const hasImageValue = (value) => Boolean(value && String(value).trim())

const validateMobile = (phone, { required = true } = {}) => {
  const digits = sanitizeDigits(phone)
  if (!digits) {
    if (required) throw validationError('Mobile number is required')
    return null
  }
  if (!MOBILE_REGEX.test(digits)) {
    throw validationError('Mobile number must contain exactly 10 digits.')
  }
  return digits
}

const validateAadhaar = (aadhaar, { required = true } = {}) => {
  const digits = sanitizeDigits(aadhaar)
  if (!digits) {
    if (required) throw validationError('Aadhaar is required')
    return null
  }
  if (!AADHAAR_REGEX.test(digits)) {
    throw validationError('Aadhaar number must contain exactly 12 digits.')
  }
  return digits
}

const validatePan = (pan, { required = true } = {}) => {
  const normalized = sanitizePan(pan)
  if (!normalized) {
    if (required) throw validationError('PAN is required')
    return null
  }
  if (!PAN_REGEX.test(normalized)) {
    throw validationError('PAN number is invalid.')
  }
  return normalized
}

const validateRequiredField = (value, label) => {
  if (value == null || String(value).trim() === '') {
    throw validationError(`${label} is required`)
  }
}

const validateRequiredImages = (data, { requireAll = true } = {}) => {
  if (!requireAll) return

  const photo = data.photo
  const aadhaarFront = data.aadhaarFront || data.aadhaarDoc
  const aadhaarBack = data.aadhaarBack

  if (!hasImageValue(photo) || !hasImageValue(aadhaarFront) || !hasImageValue(aadhaarBack)) {
    throw validationError('This document is required.')
  }
}

const validateCustomerIdentity = (data, { requireImages = true, requireAllFields = true } = {}) => {
  if (requireAllFields) {
    validateRequiredField(data.name, 'Name')
    validateRequiredField(data.address, 'Address')
    validateRequiredField(data.city, 'City')
    validateRequiredField(data.state, 'State')
  }

  const phone = validateMobile(data.phone)
  const aadhaar = validateAadhaar(data.aadhaar)
  const pan = validatePan(data.pan)

  if (requireImages) {
    validateRequiredImages(data)
  }

  return {
    ...data,
    phone,
    aadhaar,
    pan,
  }
}

const validateExpensePayload = (body, { existingReceipt = null } = {}) => {
  validateRequiredField(body.type, 'Expense type')
  validateRequiredField(body.date, 'Date')

  if (body.amount === undefined || body.amount === null || body.amount === '') {
    throw validationError('Amount is required')
  }

  const amount = Number(body.amount)
  if (Number.isNaN(amount) || amount < 0) {
    throw validationError('Amount is required')
  }

  const receipt = body.receipt || body.receiptUrl || existingReceipt
  if (!hasImageValue(receipt)) {
    throw validationError('This document is required.')
  }

  return { amount, receipt }
}

const validateSettingsPhone = (phone) => {
  if (phone == null || String(phone).trim() === '') return null
  return validateMobile(phone, { required: false })
}

module.exports = {
  MOBILE_REGEX,
  AADHAAR_REGEX,
  PAN_REGEX,
  validationError,
  sanitizeDigits,
  sanitizePan,
  validateMobile,
  validateAadhaar,
  validatePan,
  validateRequiredField,
  validateRequiredImages,
  validateCustomerIdentity,
  validateExpensePayload,
  validateSettingsPhone,
}
