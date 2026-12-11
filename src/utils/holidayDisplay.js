import { formatPayDate } from '@/utils/payPeriodDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors be Holiday::TYPES
export const HOLIDAY_TYPE_OPTIONS = freezeEntries([
  { value: 'regular', label: 'Regular holiday' },
  { value: 'special_non_working', label: 'Special non-working' },
  { value: 'special_working', label: 'Special working' },
  { value: 'school_declared_no_class', label: 'School-declared no class' },
])

export const HOLIDAY_COLUMNS = freezeEntries([
  { key: 'date', label: 'Date' },
  { key: 'name', label: 'Name' },
  { key: 'type', label: 'Type' },
  { key: 'pay', label: 'Counts as holiday' },
])

export function getHolidayTypeLabel(type) {
  const matchedOption = HOLIDAY_TYPE_OPTIONS.find((option) => option.value === type)
  return matchedOption ? matchedOption.label : NO_VALUE_LABEL
}

export function buildHolidayRows(holidays) {
  if (!Array.isArray(holidays)) return []
  return holidays.map((holiday) => ({
    key: `holiday-${holiday.id}`,
    id: holiday.id,
    dateText: formatPayDate(holiday.date),
    name: holiday.name,
    typeText: getHolidayTypeLabel(holiday.type),
    payText: holiday.is_pay_holiday === true ? 'Yes' : 'No',
  }))
}

export function buildHolidayDeleteMessage(holiday) {
  return `Delete ${holiday?.name} on ${formatPayDate(holiday?.date)}? Open pay dates it moved go back.`
}
