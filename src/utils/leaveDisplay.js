import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { toSignedCents } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const CENTS_PER_DAY = 100
const ONE_DAY_CENTS = 100
const TRAILING_ZERO_PATTERN = /0$/
const PART_SEPARATOR = ' · '
const RANGE_SEPARATOR = ' – '
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'

export const HALF_DAY_PORTION_OPTIONS = Object.freeze([
  Object.freeze({ value: 'am', label: 'Morning (AM)' }),
  Object.freeze({ value: 'pm', label: 'Afternoon (PM)' }),
])
const PORTION_SHORT_LABELS = Object.freeze({ am: 'AM', pm: 'PM' })

// mirrors be LeaveRequest statuses
export const LEAVE_REQUEST_STATUS_OPTIONS = Object.freeze([
  Object.freeze({ value: 'pending', label: 'Pending' }),
  Object.freeze({ value: 'approved', label: 'Approved' }),
  Object.freeze({ value: 'rejected', label: 'Rejected' }),
  Object.freeze({ value: 'cancelled', label: 'Cancelled' }),
])
const STATUS_CHIPS = Object.freeze({
  pending: Object.freeze({ label: 'Pending', colorClass: 'bg-warning-soft text-warning' }),
  approved: Object.freeze({ label: 'Approved', colorClass: 'bg-success-soft text-success' }),
  rejected: Object.freeze({ label: 'Rejected', colorClass: 'bg-danger-soft text-danger' }),
  cancelled: Object.freeze({ label: 'Cancelled', colorClass: NEUTRAL_CHIP_CLASS }),
})
const UNKNOWN_STATUS_CHIP = Object.freeze({ label: NO_VALUE_LABEL, colorClass: NEUTRAL_CHIP_CLASS })
const PAID_CHIP = Object.freeze({ label: 'Paid', colorClass: 'bg-success-soft text-success' })
const UNPAID_CHIP = Object.freeze({ label: 'Unpaid', colorClass: NEUTRAL_CHIP_CLASS })

function formatHundredths(hundredths) {
  const absoluteHundredths = Math.abs(hundredths)
  const wholeText = String(Math.floor(absoluteHundredths / CENTS_PER_DAY))
  const fractionText = String(absoluteHundredths % CENTS_PER_DAY).padStart(2, '0').replace(TRAILING_ZERO_PATTERN, '')
  const unsignedText = fractionText === '' || fractionText === '0' ? wholeText : `${wholeText}.${fractionText}`
  return hundredths < 0 ? `-${unsignedText}` : unsignedText
}

export function formatLeaveDayNumber(daysValue) {
  const hundredths = toSignedCents(daysValue)
  return hundredths === null ? NO_VALUE_LABEL : formatHundredths(hundredths)
}

export function formatLeaveDays(daysValue) {
  const hundredths = toSignedCents(daysValue)
  if (hundredths === null) return NO_VALUE_LABEL
  return `${formatHundredths(hundredths)} ${hundredths === ONE_DAY_CENTS ? 'day' : 'days'}`
}

export function formatSignedLeaveDays(daysValue) {
  const hundredths = toSignedCents(daysValue)
  if (hundredths === null) return NO_VALUE_LABEL
  return hundredths > 0 ? `+${formatHundredths(hundredths)}` : formatHundredths(hundredths)
}

export function formatDaysByYear(daysByYear) {
  if (daysByYear === null || typeof daysByYear !== 'object') return ''
  const yearKeys = Object.keys(daysByYear).sort()
  if (yearKeys.length < 2) return ''
  return yearKeys.map((yearKey) => `${yearKey}: ${formatLeaveDays(daysByYear[yearKey])}`).join(PART_SEPARATOR)
}

export function getHalfDayPortionShortLabel(portion) {
  return PORTION_SHORT_LABELS[portion] ?? ''
}

export function formatLeaveRange(leaveRecord) {
  const startDate = leaveRecord?.start_date
  const endDate = leaveRecord?.end_date
  if (!startDate || !endDate) return NO_VALUE_LABEL
  const rangeText =
    startDate === endDate
      ? formatDisplayDate(startDate)
      : formatDisplayDate(startDate) + RANGE_SEPARATOR + formatDisplayDate(endDate)
  const portionLabel = getHalfDayPortionShortLabel(leaveRecord.half_day_portion)
  return portionLabel === '' ? rangeText : rangeText + PART_SEPARATOR + portionLabel
}

export function getLeaveRequestStatusChip(status) {
  return STATUS_CHIPS[status] ?? UNKNOWN_STATUS_CHIP
}

export function getPaidChip(isPaid) {
  return isPaid === true ? PAID_CHIP : UNPAID_CHIP
}
