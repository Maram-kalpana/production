import { useState, useEffect, useMemo } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { TextField, Button, MenuItem, Typography, Box } from '@mui/material'
import dayjs from 'dayjs'
import toast from 'react-hot-toast'
import { formatCurrency, parseDurationInput } from '../utils/helpers'
import { resolveImageForSubmit } from '../utils/fileHelpers'
import { getVacantFloors, getVacantRooms, getVacantBedsForRoom, filterVacantBeds, enrichBedsWithRooms } from '../utils/vacancyHelpers'
import { fieldSx, primaryButtonSx, drawerFormStackSx, amountFieldSx, drawerSectionSx, drawerSelectMenuProps } from '../utils/layout'
import { rhfRequired, rhfMobileRules, rhfAadhaarRules, rhfPanRules, validateRequiredUpload } from '../utils/validators'
import DateTimeSplitField, { combineDateAndTime } from './DateTimeSplitField'
import DatePickerField from './DatePickerField'
import FileUpload from './FileUpload'
import FormField from './FormField'
import PaymentStatusSelect from './PaymentStatusSelect'

const paymentTypes = ['Cash', 'UPI', 'Card', 'Bank Transfer']

const BookingForm = ({ floors, rooms, beds, onSubmit, onCancel, loading = false }) => {
  const [photoFile, setPhotoFile] = useState(null)
  const [aadhaarFile, setAadhaarFile] = useState(null)
  const [aadhaarBackFile, setAadhaarBackFile] = useState(null)
  const [fileErrors, setFileErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  const now = dayjs()
  const { control, handleSubmit, watch, setValue, reset, formState: { errors } } = useForm({
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '', phone: '', address: '', city: '', state: '',
      aadhaar: '', pan: '', floorId: '', roomId: '', bedId: '',
      stayType: 'Days', duration: '', advancePaid: '', totalAmount: '',
      checkInDate: now.format('YYYY-MM-DD'),
      checkInTime: now.format('HH:mm'),
      checkOutDate: '',
      checkOutTime: '',
      advancePaymentType: 'Cash',
      advancePaymentDate: now.format('YYYY-MM-DD'),
      balancePaymentType: 'Cash',
      balancePaymentDate: '',
      paymentStatus: 'pending',
      balancePaymentStatus: 'pending',
    },
  })

  const selectedFloor = watch('floorId')
  const selectedRoom = watch('roomId')
  const selectedBed = watch('bedId')
  const durationRaw = watch('duration')
  const { duration, stayType: parsedStayType } = parseDurationInput(durationRaw)
  const advancePaid = Number(watch('advancePaid')) || 0
  const totalAmount = Number(watch('totalAmount')) || 0
  const checkInDate = watch('checkInDate')
  const checkInTime = watch('checkInTime')

  const enrichedBeds = useMemo(() => enrichBedsWithRooms(beds, rooms), [beds, rooms])
  const vacantBedsList = useMemo(() => filterVacantBeds(enrichedBeds), [enrichedBeds])
  const vacantFloors = useMemo(
    () => getVacantFloors(floors, vacantBedsList, rooms),
    [floors, vacantBedsList, rooms],
  )
  const vacantRooms = useMemo(
    () => getVacantRooms(rooms, vacantBedsList, floors, selectedFloor),
    [rooms, vacantBedsList, floors, selectedFloor],
  )
  const filteredBeds = useMemo(
    () => getVacantBedsForRoom(vacantBedsList, selectedRoom, rooms),
    [vacantBedsList, selectedRoom, rooms],
  )

  const selectedBedData = enrichedBeds.find((b) => String(b.id) === String(selectedBed))
  const balanceAmount = Math.max(0, totalAmount - (advancePaid || 0))

  useEffect(() => { setValue('roomId', ''); setValue('bedId', '') }, [selectedFloor, setValue])
  useEffect(() => { setValue('bedId', '') }, [selectedRoom, setValue])
  useEffect(() => {
    if (selectedBedData && duration) {
      setValue('totalAmount', selectedBedData.cost * (duration || 0))
    }
  }, [selectedBed, duration, selectedBedData, setValue])
  useEffect(() => {
    if (balanceAmount <= 0 && totalAmount > 0) setValue('paymentStatus', 'completed')
    else if (balanceAmount > 0) setValue('paymentStatus', 'pending')
  }, [balanceAmount, totalAmount, setValue])

  const clearFileError = (key) => {
    setFileErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  const validateFiles = () => {
    const nextErrors = {}
    const photoResult = validateRequiredUpload(photoFile)
    if (photoResult !== true) nextErrors.photo = photoResult
    const aadhaarResult = validateRequiredUpload(aadhaarFile)
    if (aadhaarResult !== true) nextErrors.aadhaarFront = aadhaarResult
    const aadhaarBackResult = validateRequiredUpload(aadhaarBackFile)
    if (aadhaarBackResult !== true) nextErrors.aadhaarBack = aadhaarBackResult
    setFileErrors(nextErrors)
    return Object.keys(nextErrors).length === 0
  }

  const handleFormSubmit = async (data) => {
    console.log('[BookingForm] handleFormSubmit called', { bedId: data.bedId, floorId: data.floorId, roomId: data.roomId })

    console.log('[BookingForm] before validateFiles()')
    const filesValid = validateFiles()
    console.log('[BookingForm] after validateFiles()', { filesValid, fileErrors })
    if (!filesValid) {
      toast.error('Please upload all required documents')
      throw new Error('Required document uploads are missing')
    }

    if (!data.floorId || !data.roomId || !data.bedId) {
      console.warn('[BookingForm] missing floor/room/bed selection', data)
      toast.error('Please select floor, room, and bed')
      throw new Error('Floor, room, and bed are required')
    }

    if (!selectedBedData || !filterVacantBeds([selectedBedData]).length) {
      console.warn('[BookingForm] selected bed unavailable', { selectedBed: data.bedId, selectedBedData })
      toast.error('Selected bed is no longer available. Please choose another bed.')
      throw new Error('Selected bed is not available')
    }

    if (typeof onSubmit !== 'function') {
      console.error('[BookingForm] onSubmit prop is not a function', typeof onSubmit)
      toast.error('Booking form is misconfigured. Please refresh the page.')
      throw new Error('onSubmit prop is not a function')
    }

    setSubmitting(true)
    try {
      console.log('[BookingForm] before Promise.all image uploads')
      const [photo, aadhaarDoc, aadhaarBack] = await Promise.all([
        resolveImageForSubmit(photoFile, null, 'photo'),
        resolveImageForSubmit(aadhaarFile, null, 'aadhaarFront'),
        resolveImageForSubmit(aadhaarBackFile, null, 'aadhaarBack'),
      ])
      console.log('[BookingForm] after image uploads', { photo: !!photo, aadhaarDoc: !!aadhaarDoc, aadhaarBack: !!aadhaarBack })

      if (!photo || !aadhaarDoc || !aadhaarBack) {
        toast.error('Image upload failed. Please re-upload all documents.')
        throw new Error('One or more image uploads did not return a URL')
      }

      const checkInDateTime = combineDateAndTime(data.checkInDate, data.checkInTime)
      const payload = {
        ...data,
        stayType: parsedStayType,
        duration: duration || 1,
        durationLabel: parseDurationInput(data.duration).label,
        checkInDateTime,
        checkOutDateTime: null,
        bedCost: selectedBedData?.cost || 0,
        totalAmount,
        balanceAmount,
        advancePaymentDate: combineDateAndTime(data.advancePaymentDate, data.checkInTime),
        balancePaymentDate: data.balancePaymentDate
          ? combineDateAndTime(data.balancePaymentDate, data.checkInTime)
          : '',
        photo,
        aadhaarDoc,
        aadhaarFront: aadhaarDoc,
        aadhaarBack,
        paymentStatus: balanceAmount > 0
          ? (data.balancePaymentStatus === 'completed' ? 'completed' : 'pending')
          : (data.paymentStatus === 'completed' ? 'completed' : 'pending'),
      }

      console.log('[BookingForm] before onSubmit()', { bedId: payload.bedId, hasPhoto: !!payload.photo })
      await onSubmit(payload)
      console.log('[BookingForm] after onSubmit() success')

      reset()
      setPhotoFile(null)
      setAadhaarFile(null)
      setAadhaarBackFile(null)
      setFileErrors({})
    } catch (err) {
      console.error('[BookingForm] submit error:', err)
      console.error(err.stack)
      toast.error(
        err.response?.data?.message
        || err.response?.data?.error
        || err.message
        || 'Booking creation failed',
      )
      throw err
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit(handleFormSubmit, (fieldErrors) => {
      console.warn('[BookingForm] react-hook-form validation failed', fieldErrors)
      toast.error('Please fix the highlighted fields before saving')
    })} sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, minWidth: 0, maxWidth: '100%', width: '100%' }}>
      {loading && (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 1 }}>
          Loading available beds...
        </Typography>
      )}
      {!loading && vacantBedsList.length === 0 && (
        <Typography variant="body2" color="error" sx={{ textAlign: 'center', py: 1 }}>
          No vacant beds available
        </Typography>
      )}

      <Section title="Customer Information">
        <FormField control={control} name="name" label="Full Name" rules={rhfRequired('Name')} errors={errors} required />
        <FormField control={control} name="phone" label="Mobile Number" rules={rhfMobileRules} errors={errors} required inputType="mobile" />
        <FormField control={control} name="address" label="Address" rules={rhfRequired('Address')} errors={errors} required />
        <FormField control={control} name="city" label="City" rules={rhfRequired('City')} errors={errors} required />
        <FormField control={control} name="state" label="State" rules={rhfRequired('State')} errors={errors} required />
      </Section>

      <Section title="Identity Information">
        <FormField control={control} name="aadhaar" label="Aadhaar Number" rules={rhfAadhaarRules} errors={errors} required inputType="aadhaar" />
        <FormField control={control} name="pan" label="PAN Number" rules={rhfPanRules} errors={errors} required inputType="pan" />
        <Box sx={{ gridColumn: '1 / -1' }}>
          <FileUpload
            label="Photo"
            value={photoFile}
            onChange={(value) => { setPhotoFile(value); clearFileError('photo') }}
            accept="image/*"
            captureMode="user"
            required
            error={fileErrors.photo}
          />
        </Box>
        <Box sx={{ gridColumn: '1 / -1' }}>
          <FileUpload
            label="Aadhaar Front"
            value={aadhaarFile}
            onChange={(value) => { setAadhaarFile(value); clearFileError('aadhaarFront') }}
            accept="image/*"
            required
            error={fileErrors.aadhaarFront}
          />
        </Box>
        <Box sx={{ gridColumn: '1 / -1' }}>
          <FileUpload
            label="Aadhaar Back"
            value={aadhaarBackFile}
            onChange={(value) => { setAadhaarBackFile(value); clearFileError('aadhaarBack') }}
            accept="image/*"
            required
            error={fileErrors.aadhaarBack}
          />
        </Box>
      </Section>

      <Section title="Booking Information">
        <Controller name="floorId" control={control} rules={{ required: 'Select a floor' }} render={({ field }) => (
          <TextField
            {...field}
            select
            fullWidth
            label="Floor"
            required
            error={!!errors.floorId}
            helperText={errors.floorId?.message || (vacantFloors.length === 0 ? 'No floors with vacant beds' : '')}
            sx={fieldSx}
            SelectProps={{ MenuProps: drawerSelectMenuProps }}
          >
            {vacantFloors.length === 0
              ? <MenuItem value="" disabled>No vacant floors available</MenuItem>
              : [
                <MenuItem key="" value=""><em>Select floor</em></MenuItem>,
                ...vacantFloors.map((f) => (
                  <MenuItem key={f.id} value={f.id}>{f.name || `Floor ${f.number}`}</MenuItem>
                )),
              ]}
          </TextField>
        )} />
        <Controller name="roomId" control={control} rules={{ required: 'Select a room' }} render={({ field }) => (
          <TextField
            {...field}
            select
            fullWidth
            label="Room"
            required
            disabled={!selectedFloor}
            error={!!errors.roomId}
            helperText={
              errors.roomId?.message
              || (!selectedFloor ? 'Select a floor first' : vacantRooms.length === 0 ? 'No vacant rooms on this floor' : '')
            }
            sx={fieldSx}
            SelectProps={{ MenuProps: drawerSelectMenuProps }}
          >
            {vacantRooms.length === 0
              ? <MenuItem value="" disabled>No vacant rooms available</MenuItem>
              : [
                <MenuItem key="" value=""><em>Select room</em></MenuItem>,
                ...vacantRooms.map((r) => (
                  <MenuItem key={r.id} value={r.id}>Room {r.roomNumber}</MenuItem>
                )),
              ]}
          </TextField>
        )} />
        <Controller name="bedId" control={control} rules={{
          required: 'Select a bed',
          validate: (value) => {
            const bed = enrichedBeds.find((b) => String(b.id) === String(value))
            if (!bed) return 'Select a bed'
            if (!filterVacantBeds([bed]).length) return 'Selected bed is already occupied'
            return true
          },
        }} render={({ field }) => (
          <TextField
            {...field}
            select
            fullWidth
            label="Bed"
            required
            disabled={!selectedRoom}
            error={!!errors.bedId}
            helperText={
              errors.bedId?.message
              || (!selectedRoom ? 'Select a room first' : filteredBeds.length === 0 ? 'No vacant beds in this room' : '')
            }
            sx={fieldSx}
            SelectProps={{ MenuProps: drawerSelectMenuProps }}
          >
            {filteredBeds.length === 0
              ? <MenuItem value="" disabled>No vacant beds available</MenuItem>
              : [
                <MenuItem key="" value=""><em>Select bed</em></MenuItem>,
                ...filteredBeds.map((b) => (
                  <MenuItem key={b.id} value={b.id}>Bed {b.bedNumber} — {formatCurrency(b.cost)}</MenuItem>
                )),
              ]}
          </TextField>
        )} />
        {selectedBedData && (
          <Box sx={{ gridColumn: '1 / -1', p: 1.5, bgcolor: '#f8fafc', borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary">Bed Details</Typography>
            <Typography variant="body2">
              Bed {selectedBedData.bedNumber} · {selectedBedData.bedType || 'Standard'} · {formatCurrency(selectedBedData.cost)}/night
            </Typography>
          </Box>
        )}
        <Box sx={{ gridColumn: '1 / -1' }}>
          <Controller name="duration" control={control} rules={{ required: 'Duration is required' }} render={({ field }) => (
            <TextField
              {...field}
              fullWidth
              label="Duration"
              required
              placeholder="e.g. 3 Days, 2 Weeks"
              error={!!errors.duration}
              helperText={errors.duration?.message}
              sx={amountFieldSx}
              size="small"
            />
          )} />
        </Box>
        <Box sx={{ gridColumn: '1 / -1' }}>
          <DateTimeSplitField
            dateLabel="Check-In Date"
            timeLabel="Check-In Time"
            dateValue={checkInDate}
            timeValue={checkInTime}
            onDateChange={(v) => setValue('checkInDate', v, { shouldValidate: true })}
            onTimeChange={(v) => setValue('checkInTime', v)}
            required
          />
        </Box>
      </Section>

      <Section title="Payment Information">
        <Controller name="totalAmount" control={control} rules={{ required: true, min: 0 }} render={({ field }) => (
          <TextField
            {...field}
            fullWidth
            type="number"
            label="Total Amount"
            onChange={(e) => field.onChange(Number(e.target.value))}
            sx={amountFieldSx}
            size="small"
          />
        )} />
        <Controller name="advancePaid" control={control} render={({ field }) => (
          <TextField {...field} fullWidth type="number" label="Advance" onChange={(e) => field.onChange(Number(e.target.value))} sx={amountFieldSx} size="small" />
        )} />
        <Controller name="advancePaymentType" control={control} render={({ field }) => (
          <TextField {...field} select fullWidth label="Advance Payment Type" sx={fieldSx} size="small" SelectProps={{ MenuProps: drawerSelectMenuProps }}>
            {paymentTypes.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
          </TextField>
        )} />
        <Controller name="advancePaymentDate" control={control} render={({ field: { value, onChange } }) => (
          <DatePickerField label="Advance Payment Date" value={value} onChange={onChange} />
        )} />
        <Controller name="paymentStatus" control={control} render={({ field }) => (
          <PaymentStatusSelect label="Advance Payment Status" value={field.value} onChange={field.onChange} />
        )} />
        <TextField
          fullWidth
          label="Balance"
          value={formatCurrency(balanceAmount)}
          InputProps={{ readOnly: true }}
          sx={{ ...fieldSx, '& input': { fontWeight: 600, color: balanceAmount > 0 ? '#ea580c' : '#15803d' } }}
          size="small"
        />
        {balanceAmount > 0 && (
          <>
            <Controller name="balancePaymentType" control={control} render={({ field }) => (
              <TextField {...field} select fullWidth label="Balance Payment Type" sx={fieldSx} size="small" SelectProps={{ MenuProps: drawerSelectMenuProps }}>
                {paymentTypes.map((t) => <MenuItem key={t} value={t}>{t}</MenuItem>)}
              </TextField>
            )} />
            <Controller name="balancePaymentDate" control={control} render={({ field: { value, onChange } }) => (
              <DatePickerField label="Balance Payment Date" value={value} onChange={onChange} />
            )} />
            <Controller name="balancePaymentStatus" control={control} render={({ field }) => (
              <PaymentStatusSelect label="Balance Payment Status" value={field.value} onChange={field.onChange} />
            )} />
          </>
        )}
      </Section>

      <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'flex-end', pt: 1 }}>
        <Button variant="outlined" onClick={onCancel} sx={{ height: 44 }}>Cancel</Button>
        <Button
          type="submit"
          variant="contained"
          sx={primaryButtonSx}
          disabled={loading || submitting || vacantBedsList.length === 0}
        >
          {submitting ? 'Saving...' : 'Save Booking'}
        </Button>
      </Box>
    </Box>
  )
}

const Section = ({ title, children }) => (
  <Box sx={{ ...drawerSectionSx }}>
    <Typography variant="subtitle2" sx={{ fontFamily: 'Poppins', fontWeight: 600, mb: 1, color: '#0f172a', fontSize: '0.8125rem' }}>{title}</Typography>
    <Box sx={drawerFormStackSx}>{children}</Box>
  </Box>
)

export default BookingForm
