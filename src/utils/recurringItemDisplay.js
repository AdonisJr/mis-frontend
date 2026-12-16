import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { SEMI_MONTHLY_FREQUENCY } from '@/utils/payPeriodDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors be EmployeeRecurringItem amount bases
export const AMOUNT_BASIS_OPTIONS = freezeEntries([
  { value: 'per_period', label: 'Per pay period' },
  { value: 'per_month', label: "Per month (split across the month's pay periods)" },
])
// mirrors be EmployeeRecurringItem cut-off values
export const CUTOFF_EVERY = 'every'
export const CUT_OFF_OPTIONS = freezeEntries([
  { value: CUTOFF_EVERY, label: 'Every pay period' },
  { value: 'first', label: 'First cut-off only' },
  { value: 'second', label: 'Second cut-off only' },
])

export const RECURRING_ITEM_COLUMNS = freezeEntries([
  { key: 'type', label: 'Type' },
  { key: 'amount', label: 'Amount' },
  { key: 'cutoff', label: 'Cut-off' },
  { key: 'dates', label: 'Effective' },
  { key: 'status', label: 'Status' },
])

const ACTIVE_CHIP = Object.freeze({ label: 'Active', colorClass: 'bg-success-soft text-success' })
const SCHEDULED_CHIP = Object.freeze({ label: 'Scheduled', colorClass: 'bg-neutral-soft text-neutral' })
const ENDED_CHIP = Object.freeze({ label: 'Ended', colorClass: 'bg-neutral-soft text-neutral' })
export const USED_IN_PAYROLL_CHIP = Object.freeze({ label: 'Used in payroll', colorClass: 'bg-neutral-soft text-neutral' })
const OPEN_ENDED_TEXT = 'Open-ended'
const DATE_RANGE_SEPARATOR = ' – '

function findOptionLabel(options, optionValue) {
  const matchedOption = options.find((option) => option.value === optionValue)
  return matchedOption ? matchedOption.label : NO_VALUE_LABEL
}

export function getAmountBasisLabel(amountBasis) {
  return findOptionLabel(AMOUNT_BASIS_OPTIONS, amountBasis)
}

export function getCutOffLabel(cutoff) {
  return findOptionLabel(CUT_OFF_OPTIONS, cutoff)
}

export function listCutOffOptions(frequency) {
  if (frequency === SEMI_MONTHLY_FREQUENCY) return CUT_OFF_OPTIONS
  return CUT_OFF_OPTIONS.filter((option) => option.value === CUTOFF_EVERY)
}

export function getRecurringItemChip(recurringItem, todayIso) {
  if (recurringItem?.start_date > todayIso) return SCHEDULED_CHIP
  if (recurringItem?.end_date && recurringItem.end_date < todayIso) return ENDED_CHIP
  return ACTIVE_CHIP
}

export function formatRecurringDates(recurringItem) {
  const endText = recurringItem?.end_date ? formatDisplayDate(recurringItem.end_date) : OPEN_ENDED_TEXT
  return formatDisplayDate(recurringItem?.start_date) + DATE_RANGE_SEPARATOR + endText
}

export function buildRecurringItemDeleteMessage(recurringItem) {
  return `Delete the recurring ${recurringItem?.pay_item_type?.name ?? 'item'}? Payroll stops applying it.`
}

export function buildLockedItemNote(recurringItem) {
  const baseNote = 'An approved payroll used this item. Only its end date can change'
  const minEndDate = recurringItem?.min_end_date
  return minEndDate ? `${baseNote}, to ${formatDisplayDate(minEndDate)} or later.` : `${baseNote}.`
}
