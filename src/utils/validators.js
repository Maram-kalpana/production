export const MOBILE_REGEX = /^\d{10}$/
export const AADHAAR_REGEX = /^\d{12}$/
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/

export const mobileMessages = {
  required: 'Mobile number is required',
  invalid: 'Mobile number must contain exactly 10 digits.',
}

export const aadhaarMessages = {
  required: 'Aadhaar is required',
  invalid: 'Aadhaar number must contain exactly 12 digits.',
}

export const panMessages = {
  required: 'PAN is required',
  invalid: 'Enter a valid PAN number.',
}

export const imageMessages = {
  required: 'This document is required.',
}

export const requiredLabel = (label) => `${label} is required`

export const sanitizeDigits = (value, maxLength) => String(value ?? '').replace(/\D/g, '').slice(0, maxLength)

export const sanitizePan = (value) => String(value ?? '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 10)

export const validateMobile = (value, { required = true } = {}) => {
  const digits = sanitizeDigits(value)
  if (!digits) return required ? mobileMessages.required : true
  return MOBILE_REGEX.test(digits) ? true : mobileMessages.invalid
}

export const validateAadhaar = (value, { required = true } = {}) => {
  const digits = sanitizeDigits(value)
  if (!digits) return required ? aadhaarMessages.required : true
  return AADHAAR_REGEX.test(digits) ? true : aadhaarMessages.invalid
}

export const validatePan = (value, { required = true } = {}) => {
  const normalized = sanitizePan(value)
  if (!normalized) return required ? panMessages.required : true
  return PAN_REGEX.test(normalized) ? true : panMessages.invalid
}

export const hasUploadedFile = (fileState) => Boolean(
  fileState?.file
  || fileState?.existingUrl
  || (fileState?.preview && !String(fileState.preview).startsWith('blob:')),
)

export const validateRequiredUpload = (fileState) => (
  hasUploadedFile(fileState) ? true : imageMessages.required
)

export const rhfMobileRules = {
  required: mobileMessages.required,
  validate: (value) => {
    const result = validateMobile(value)
    return result === true ? true : result
  },
}

export const rhfAadhaarRules = {
  required: aadhaarMessages.required,
  validate: (value) => {
    const result = validateAadhaar(value)
    return result === true ? true : result
  },
}

export const rhfPanRules = {
  required: panMessages.required,
  validate: (value) => {
    const result = validatePan(value)
    return result === true ? true : result
  },
}

export const rhfRequired = (label) => ({ required: requiredLabel(label) })

/** Inline validation for non-RHF forms. Returns { field: message } */
export const validateIdentityFields = (fields, { requireImages = false, fileStates = {} } = {}) => {
  const errors = {}

  const nameResult = fields.name?.trim() ? true : requiredLabel('Name')
  if (nameResult !== true) errors.name = nameResult

  const phoneResult = validateMobile(fields.phone)
  if (phoneResult !== true) errors.phone = phoneResult

  const addressResult = fields.address?.trim() ? true : requiredLabel('Address')
  if (addressResult !== true) errors.address = addressResult

  const cityResult = fields.city?.trim() ? true : requiredLabel('City')
  if (cityResult !== true) errors.city = cityResult

  const stateResult = fields.state?.trim() ? true : requiredLabel('State')
  if (stateResult !== true) errors.state = stateResult

  const aadhaarResult = validateAadhaar(fields.aadhaar)
  if (aadhaarResult !== true) errors.aadhaar = aadhaarResult

  const panResult = validatePan(fields.pan)
  if (panResult !== true) errors.pan = panResult

  if (requireImages) {
    ;[
      ['photo', 'Photo'],
      ['aadhaarFront', 'Aadhaar Front'],
      ['aadhaarBack', 'Aadhaar Back'],
    ].forEach(([key]) => {
      const uploadResult = validateRequiredUpload(fileStates[key])
      if (uploadResult !== true) errors[key] = uploadResult
    })
  }

  return errors
}

export const validateExpenseForm = (form, receiptFile, { requireReceipt = true } = {}) => {
  const errors = {}

  if (!form.type?.trim()) errors.type = requiredLabel('Expense type')
  if (!form.date) errors.date = requiredLabel('Date')
  if (form.amount === '' || form.amount == null || Number.isNaN(Number(form.amount))) {
    errors.amount = requiredLabel('Amount')
  }

  if (requireReceipt) {
    const receiptResult = validateRequiredUpload(receiptFile)
    if (receiptResult !== true) errors.receipt = receiptResult
  }

  return errors
}

export const validateSettingsForm = (form) => {
  const errors = {}
  if (!form.hotelName?.trim()) errors.hotelName = requiredLabel('Hotel name')
  if (form.phone?.trim()) {
    const phoneResult = validateMobile(form.phone, { required: false })
    if (phoneResult !== true) errors.phone = phoneResult
  }
  return errors
}
