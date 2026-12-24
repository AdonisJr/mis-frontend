import { buildDtrCell, formatDtrDateLabel } from '@/utils/dtrDisplay.js'
import { buildEmploymentRows } from '@/utils/hrEmployeeDisplay.js'
import { LEAVE_BALANCE_COLUMNS } from '@/utils/leaveBalanceDisplay.js'
import { LEAVE_REQUEST_COLUMNS, buildLeaveRequestRows } from '@/utils/leaveRequestDisplay.js'
import { buildLeaveTypeOptions } from '@/utils/leaveTypeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { CORRECTION_COLUMNS, OVERTIME_COLUMNS } from '@/utils/timekeepingRequestDisplay.js'

const MONTH_PATTERN = /^(?<year>\d{4})-(?<month>0[1-9]|1[0-2])$/
const SEPARATION_LABELS = Object.freeze(['Separation date', 'Separation reason'])
const EMPLOYEE_COLUMN_KEY = 'employee'
const DAYS_FROM_ZERO_TO_LAST = 0

export const NO_RECORD_TEXT = 'No HR record is linked to your login. Ask HR to link one.'

function omitEmployeeColumn(columns) {
  return Object.freeze(columns.filter((column) => column.key !== EMPLOYEE_COLUMN_KEY))
}

export const OWN_LEAVE_BALANCE_COLUMNS = omitEmployeeColumn(LEAVE_BALANCE_COLUMNS)
export const OWN_LEAVE_REQUEST_COLUMNS = omitEmployeeColumn(LEAVE_REQUEST_COLUMNS)
export const OWN_CORRECTION_COLUMNS = omitEmployeeColumn(CORRECTION_COLUMNS)
export const OWN_OVERTIME_COLUMNS = omitEmployeeColumn(OVERTIME_COLUMNS)
export const OWN_DTR_COLUMNS = Object.freeze([
  Object.freeze({ key: 'date', label: 'Date' }),
  Object.freeze({ key: 'record', label: 'Record' }),
])

export function buildProfileEmploymentRows(profile) {
  return buildEmploymentRows(profile).filter((row) => !SEPARATION_LABELS.includes(row.label))
}

function toMaskedText(maskedValue) {
  return typeof maskedValue === 'string' && maskedValue !== '' ? maskedValue : NO_VALUE_LABEL
}

// be masks every government ID; fe shows the string as it arrives
export function buildMaskedIdRows(profile) {
  return [
    { label: 'TIN', value: toMaskedText(profile?.tin) },
    { label: 'SSS no.', value: toMaskedText(profile?.sss_no) },
    { label: 'PhilHealth no.', value: toMaskedText(profile?.philhealth_no) },
    { label: 'Pag-IBIG MID', value: toMaskedText(profile?.pagibig_mid) },
  ]
}

export function buildOwnLeaveTypeOptions(types) {
  if (!Array.isArray(types)) return []
  return buildLeaveTypeOptions(types.map((leaveType) => ({ ...leaveType, is_active: true })))
}

export function buildOwnLeaveRequestRows(requests) {
  if (!Array.isArray(requests)) return []
  const baseRows = buildLeaveRequestRows(requests)
  return baseRows.map((row, rowIndex) => ({
    ...row,
    canCancel: requests[rowIndex].can_cancel === true,
    request: requests[rowIndex],
  }))
}

export function buildOwnDtrParams(monthText) {
  const monthParts = typeof monthText === 'string' ? MONTH_PATTERN.exec(monthText)?.groups : undefined
  if (!monthParts) return null
  const lastDay = new Date(Date.UTC(Number(monthParts.year), Number(monthParts.month), DAYS_FROM_ZERO_TO_LAST)).getUTCDate()
  return { date_from: `${monthText}-01`, date_to: `${monthText}-${String(lastDay).padStart(2, '0')}` }
}

export function buildOwnDtrRows(ownDtrResponse) {
  if (!Array.isArray(ownDtrResponse?.dates)) return []
  const records = Array.isArray(ownDtrResponse.records) ? ownDtrResponse.records : []
  return ownDtrResponse.dates.map((isoDate) => ({
    key: `dtr-${isoDate}`,
    dateText: formatDtrDateLabel(isoDate),
    cell: buildDtrCell(records.find((record) => record.date === isoDate)),
  }))
}
