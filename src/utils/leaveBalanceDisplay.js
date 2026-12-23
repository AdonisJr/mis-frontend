import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { formatLeaveDayNumber, formatSignedLeaveDays } from '@/utils/leaveDisplay.js'
import { toSignedCents } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const PART_SEPARATOR = ' · '
const NO_BALANCES_TEXT = 'No balances yet.'
const SYSTEM_ACTOR_NAME = 'System'
const NUMBER_KEYS = Object.freeze(['carried_in', 'accrued', 'adjusted', 'used', 'carried_out', 'expired', 'available', 'pending'])

export const LEAVE_BALANCE_COLUMNS = Object.freeze(
  [
    { key: 'employee', label: 'Employee' },
    { key: 'type', label: 'Leave type' },
    { key: 'carried_in', label: 'Carried in' },
    { key: 'accrued', label: 'Accrued' },
    { key: 'adjusted', label: 'Adjusted' },
    { key: 'used', label: 'Used' },
    { key: 'carried_out', label: 'Carried out' },
    { key: 'expired', label: 'Expired' },
    { key: 'available', label: 'Available' },
    { key: 'pending', label: 'Pending' },
  ].map((column) => Object.freeze(column)),
)

// mirrors be LeaveLedgerEntry entry types
export const LEAVE_ENTRY_TYPE_LABELS = Object.freeze({
  accrual: 'Accrual',
  carry_in: 'Carried in',
  carry_out: 'Carried out',
  expiry: 'Expired',
  adjustment: 'Adjustment',
  request_debit: 'Leave taken',
  cancel_credit: 'Cancelled leave returned',
  cash_conversion: 'Converted to cash',
})

function buildNumberFields(balance) {
  return Object.fromEntries(NUMBER_KEYS.map((numberKey) => [numberKey, formatLeaveDayNumber(balance[numberKey])]))
}

function buildBalanceRow(balance, rowContext) {
  const leaveType = balance.leave_type
  return {
    key: `balance-${balance.id}`,
    balanceId: balance.id,
    employeeId: rowContext.employee?.id ?? null,
    employeeName: formatEmployeeName(rowContext.employee),
    employee: rowContext.isFirstRow ? formatEmployeeName(rowContext.employee) : '',
    employeeNo: rowContext.employee?.employee_no ?? '',
    leaveTypeId: leaveType?.id ?? null,
    year: balance.year,
    isBalanceBased: true,
    availableText: balance.available,
    pendingText: balance.pending,
    isAvailableNegative: toSignedCents(balance.available) < 0,
    type: leaveType ? `${leaveType.code}${PART_SEPARATOR}${leaveType.name}` : NO_VALUE_LABEL,
    ...buildNumberFields(balance),
  }
}

function buildEmptyGroupRow(employee) {
  const emptyNumbers = Object.fromEntries(NUMBER_KEYS.map((numberKey) => [numberKey, NO_VALUE_LABEL]))
  return {
    key: `employee-${employee?.id}-empty`,
    balanceId: null,
    employeeId: employee?.id ?? null,
    employeeName: formatEmployeeName(employee),
    employee: formatEmployeeName(employee),
    employeeNo: employee?.employee_no ?? '',
    leaveTypeId: null,
    year: null,
    isBalanceBased: true,
    availableText: null,
    pendingText: null,
    isAvailableNegative: false,
    type: NO_BALANCES_TEXT,
    ...emptyNumbers,
  }
}

function buildGroupRows(group) {
  const balances = Array.isArray(group?.balances) ? group.balances : []
  if (balances.length === 0) return [buildEmptyGroupRow(group?.employee)]
  return balances.map((balance, balanceIndex) => buildBalanceRow(balance, { employee: group.employee, isFirstRow: balanceIndex === 0 }))
}

export function buildLeaveBalanceRows(balanceListResponse) {
  if (!Array.isArray(balanceListResponse?.employees)) return []
  return balanceListResponse.employees.flatMap(buildGroupRows)
}

export function buildEmployeeBalanceRows(employeeBalanceResponse) {
  if (!Array.isArray(employeeBalanceResponse?.balances)) return []
  return employeeBalanceResponse.balances.map((balance) =>
    buildBalanceRow(balance, { employee: employeeBalanceResponse.employee, isFirstRow: false }),
  )
}

export function buildLeaveEntryRows(balanceDetail) {
  if (!Array.isArray(balanceDetail?.entries)) return []
  return balanceDetail.entries.map((ledgerEntry) => ({
    key: `entry-${ledgerEntry.id}`,
    typeText: LEAVE_ENTRY_TYPE_LABELS[ledgerEntry.entry_type] ?? NO_VALUE_LABEL,
    amountText: formatSignedLeaveDays(ledgerEntry.amount),
    reasonText: ledgerEntry.reason ?? '',
    actorName: ledgerEntry.actor?.name ?? SYSTEM_ACTOR_NAME,
    timeText: formatManilaTimestamp(ledgerEntry.created_at),
  }))
}

export function buildCarryOverResultText(carryOverResponse) {
  const carriedCount = Number(carryOverResponse?.carried_count ?? 0)
  const forfeitedCount = Number(carryOverResponse?.forfeited_count ?? 0)
  const skippedCount = Number(carryOverResponse?.skipped_count ?? 0)
  return `Carried ${carriedCount}, forfeited ${forfeitedCount}, skipped ${skippedCount} (pending requests).`
}
