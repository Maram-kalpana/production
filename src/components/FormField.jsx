import { Controller } from 'react-hook-form'
import { TextField } from '@mui/material'
import { fieldSx } from '../utils/layout'
import { sanitizeDigits, sanitizePan } from '../utils/validators'

const requiredLabelProps = (required) => (
  required ? { required: true } : {}
)

const FormField = ({
  control,
  name,
  label,
  rules,
  errors,
  required = false,
  inputType = 'text',
  onBlur: onBlurProp,
}) => (
  <Controller
    name={name}
    control={control}
    rules={rules}
    render={({ field: { onChange, onBlur, value, ref } }) => {
      const handleChange = (event) => {
        const raw = event.target.value
        if (inputType === 'mobile' || inputType === 'aadhaar') {
          onChange(sanitizeDigits(raw, inputType === 'mobile' ? 10 : 12))
          return
        }
        if (inputType === 'pan') {
          onChange(sanitizePan(raw))
          return
        }
        onChange(raw)
      }

      const inputProps = {}
      if (inputType === 'mobile' || inputType === 'aadhaar') {
        inputProps.inputMode = 'numeric'
        inputProps.maxLength = inputType === 'mobile' ? 10 : 12
      }
      if (inputType === 'pan') {
        inputProps.maxLength = 10
        inputProps.style = { textTransform: 'uppercase' }
      }

      return (
        <TextField
          inputRef={ref}
          label={label}
          value={value ?? ''}
          onChange={handleChange}
          onBlur={(event) => {
            onBlur()
            onBlurProp?.(event)
          }}
          type="text"
          fullWidth
          required={required}
          error={!!errors[name]}
          helperText={errors[name]?.message}
          sx={fieldSx}
          inputProps={inputProps}
          InputLabelProps={requiredLabelProps(required)}
        />
      )
    }}
  />
)

export default FormField
