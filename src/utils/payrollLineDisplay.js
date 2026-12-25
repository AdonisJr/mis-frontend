import { formatMinutes } from '@/utils/dtrDisplay.js'
import { formatLedgerAmount } from '@/utils/generalLedgerDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEmployeeName, getOptionLabel, PAY_BASIS_OPTIONS, PAYMENT_METHOD_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { toCents } from '@/utils/moneyDisplay.js'
import { buildPayItemTypeOptionLabel } from '@/utils/payItemTypeDisplay.js'
import { RUN_TYPE_OFF_CYCLE } from '@/utils/payrollRunDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// be sends no combined deduction figure and fe never adds one up
export const PAYROLL_LINE_COLUMNS = freezeEntries([
  { key: 'employee', label: 'Employee' },
  { key: 'gross', label: 'Gross' },
  { key: 'shares', label: 'Contributions' },
  { key: 'tax', label: 'Tax' },
  { key: 'deductions', label: 'Other deductions' },
  { key: 'net', label: 'Net pay' },
  { key: 'payment', label: 'Payment' },
  { key: 'previous', label: 'Previous net' },
  { key: 'flags', label: 'Review' },
])
export const PAYROLL_ADJUSTMENT_COLUMNS = freezeEntries([
  { key: 'employee', label: 'Employee' },
  { key: 'type', label: 'Type' },
  { key: 'amount', label: 'Amount' },
  { key: 'reason', label: 'Reason' },
  { key: 'entered_by', label: 'Entered by' },
])
export const PAYROLL_EXCLUSION_COLUMNS = freezeEntries([
  { key: 'employee', label: 'Employee' },
  { key: 'reason', label: 'Reason' },
  { key: 'entered_by', label: 'Entered by' },
])

const DANGER_CHIP_CLASS = 'bg-danger-soft text-danger'
const WARNING_CHIP_CLASS = 'bg-warning-soft text-warning'
const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const NEGATIVE_PREFIX = '-'
const POSITIVE_PREFIX = '+'
const NET_CHANGE_CODE = 'net_change'
const DEFERRED_CODE = 'deferred_deductions'
const CODE_SEPARATOR_PATTERN = /_/g
const FOUR_DECIMAL_ZEROS_PATTERN = /^\.\d{2}00$/
const SHORT_FRACTION_LENGTH = 3
const WHOLE_PART_PATTERN = /^(-?)(\d+)(\.\d+)?$/
const THOUSANDS_PATTERN = /\B(?=(\d{3})+(?!\d))/g
const PESO_SIGN = '₱'
const REMARK_SEPARATOR = ' · '

// mirrors be PayrollVarianceChecker flags and the stored line warnings
const FLAG_LABELS = Object.freeze({
  new_employee: 'New employee',
  zero_net: 'Zero net',
  missing_time_out: 'Missing out-tap',
  no_time_records: 'No card or taps',
  days_assumed: 'Days assumed',
  rate_starts_late: 'Rate starts late',
})
const NEUTRAL_FLAG_CODES = Object.freeze(['new_employee', 'days_assumed'])
// mirrors be PayrollRunLine blockers
const BLOCKER_LABELS = Object.freeze({
  missing_pay_basis: 'No pay basis',
  missing_rate: 'No pay rate',
  missing_work_schedule: 'No work schedule',
  missing_pay_schedule: 'No pay schedule',
  negative_net: 'Negative net',
})

const SECTION_DEFINITIONS = freezeEntries([
  { key: 'earnings', title: 'Earnings', kinds: ['earning'] },
  { key: 'attendance', title: 'Absences and tardiness', kinds: ['attendance'] },
  { key: 'deductions', title: 'Deductions', kinds: ['employee_share', 'tax', 'deduction'] },
  { key: 'employer', title: 'Employer shares', kinds: ['employer_share', 'employer_cost'] },
])
const OTHER_SECTION = Object.freeze({ key: 'other', title: 'Other' })
const KNOWN_KINDS = SECTION_DEFINITIONS.flatMap((definition) => definition.kinds)

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function humanizeCode(code) {
  return String(code).replace(CODE_SEPARATOR_PATTERN, ' ')
}

function buildNetChangeLabel(line) {
  const percentText = line?.net_change_percent
  if (typeof percentText !== 'string' || percentText === '') return 'Net changed'
  const signText = percentText.startsWith(NEGATIVE_PREFIX) ? '' : POSITIVE_PREFIX
  return `Net ${signText}${percentText}%`
}

function buildFlagLabel(code, line) {
  if (code === NET_CHANGE_CODE) return buildNetChangeLabel(line)
  if (code === DEFERRED_CODE) return `Deferred ${formatLedgerAmount(line?.deferred)}`
  return FLAG_LABELS[code] ?? humanizeCode(code)
}

function buildFlagColor(code) {
  return NEUTRAL_FLAG_CODES.includes(code) ? NEUTRAL_CHIP_CLASS : WARNING_CHIP_CLASS
}

export function buildFlagChips(line) {
  const blockerChips = (Array.isArray(line?.blockers) ? line.blockers : []).map((code) => ({
    key: code,
    label: BLOCKER_LABELS[code] ?? humanizeCode(code),
    colorClass: DANGER_CHIP_CLASS,
  }))
  const warningChips = (Array.isArray(line?.flags) ? line.flags : []).map((code) => ({
    key: code,
    label: buildFlagLabel(code, line),
    colorClass: buildFlagColor(code),
  }))
  return [...blockerChips, ...warningChips]
}

function isPayableLine(line) {
  const netCents = toCents(line.net_pay)
  return netCents !== null && netCents > 0 && line.is_paid !== true
}

function buildLineRow(line) {
  return {
    key: `line-${line.id}`,
    id: line.id,
    employeeId: line.employee?.id,
    employeeName: formatEmployeeName(line.employee),
    employeeNo: line.employee?.employee_no ?? '',
    departmentText: line.employee?.department?.name ?? '',
    grossText: formatLedgerAmount(line.gross_pay),
    sharesText: formatLedgerAmount(line.employee_shares),
    taxText: formatLedgerAmount(line.withholding_tax),
    deductionsText: formatLedgerAmount(line.deductions),
    netText: formatLedgerAmount(line.net_pay),
    previousText: line.previous_net_pay === null || line.previous_net_pay === undefined ? NO_VALUE_LABEL : formatLedgerAmount(line.previous_net_pay),
    paymentText: getOptionLabel(PAYMENT_METHOD_OPTIONS, line.payment_method),
    isPaid: line.is_paid === true,
    paidText: line.is_paid === true && line.paid_on ? `Paid ${formatDisplayDate(line.paid_on)}` : '',
    canMarkPaid: isPayableLine(line),
    flagChips: buildFlagChips(line),
  }
}

export function buildPayrollLineRows(lines) {
  if (!Array.isArray(lines)) return []
  return lines.map(buildLineRow)
}

export function buildBlockingNotice(run) {
  const blockedCount = Number(run?.blocked_line_count ?? 0)
  if (blockedCount < 1) return ''
  if (blockedCount === 1) return '1 employee blocks approval. Fix the record and recompute, or exclude them.'
  return `${blockedCount} employees block approval. Fix the records and recompute, or exclude them.`
}

export function formatRateText(rateText) {
  if (typeof rateText !== 'string') return NO_VALUE_LABEL
  const wholeMatch = WHOLE_PART_PATTERN.exec(rateText.trim())
  if (wholeMatch === null) return NO_VALUE_LABEL
  const [, signText, wholeDigits, fractionText = ''] = wholeMatch
  const shownFraction = FOUR_DECIMAL_ZEROS_PATTERN.test(fractionText) ? fractionText.slice(0, SHORT_FRACTION_LENGTH) : fractionText
  return `${signText}${PESO_SIGN}${wholeDigits.replace(THOUSANDS_PATTERN, ',')}${shownFraction}`
}

function hasText(fieldValue) {
  return fieldValue !== null && fieldValue !== undefined && String(fieldValue) !== ''
}

function buildQuantityText(item) {
  if (!hasText(item.quantity) || !hasText(item.rate)) return ''
  const isSingular = Number(item.quantity) === 1
  const unitText = hasText(item.unit) ? ` ${item.unit}${isSingular ? '' : 's'}` : ''
  return `${item.quantity}${unitText} at ${formatRateText(item.rate)}`
}

function buildItemDetailText(item) {
  return [buildQuantityText(item), item.remarks].filter(hasText).join(REMARK_SEPARATOR)
}

function buildDeferredText(item) {
  const deferredCents = toCents(item.deferred_amount)
  return deferredCents !== null && deferredCents > 0 ? `Deferred ${formatLedgerAmount(item.deferred_amount)}` : ''
}

function buildItemRow(item) {
  return {
    key: `item-${item.id}`,
    name: item.name,
    detailText: buildItemDetailText(item),
    amountText: formatLedgerAmount(item.amount),
    deferredText: buildDeferredText(item),
  }
}

function findSectionKey(kind) {
  const definition = SECTION_DEFINITIONS.find((sectionDefinition) => sectionDefinition.kinds.includes(kind))
  return definition ? definition.key : OTHER_SECTION.key
}

export function buildLineSections(lineDetail) {
  const items = Array.isArray(lineDetail?.items) ? lineDetail.items : []
  return [...SECTION_DEFINITIONS, OTHER_SECTION]
    .map((definition) => ({
      key: definition.key,
      title: definition.title,
      rows: items.filter((item) => findSectionKey(item.kind) === definition.key).map(buildItemRow),
    }))
    .filter((section) => section.rows.length > 0)
}

function buildInfoItem(label, text) {
  return { key: label, label, text }
}

function buildCountText(countValue) {
  return hasText(countValue) ? String(countValue) : NO_VALUE_LABEL
}

function buildTimekeepingItems(timekeeping) {
  return [
    buildInfoItem('Days worked', buildCountText(timekeeping?.days_worked)),
    buildInfoItem('Absent days', buildCountText(timekeeping?.days_absent)),
    buildInfoItem('Paid leave days', buildCountText(timekeeping?.paid_leave_days)),
    buildInfoItem('Holidays', buildCountText(timekeeping?.holidays)),
    buildInfoItem('Late', formatMinutes(timekeeping?.late_minutes)),
    buildInfoItem('Undertime', formatMinutes(timekeeping?.undertime_minutes)),
    buildInfoItem('Overtime', formatMinutes(timekeeping?.overtime_minutes)),
    buildInfoItem('Missing out-taps', buildCountText(timekeeping?.missing_out_days)),
    buildInfoItem('Days assumed', buildCountText(timekeeping?.assumed_days)),
    buildInfoItem('Days carried over', buildCountText(timekeeping?.carried_days)),
  ]
}

export function buildLineInfoItems(lineDetail) {
  if (!isRecordObject(lineDetail)) return []
  const baseItems = [
    buildInfoItem('Pay basis', getOptionLabel(PAY_BASIS_OPTIONS, lineDetail.pay_basis)),
    buildInfoItem('Rate', formatRateText(lineDetail.rate)),
    buildInfoItem('Daily rate', formatRateText(lineDetail.daily_rate)),
    buildInfoItem('Hourly rate', formatRateText(lineDetail.hourly_rate)),
    buildInfoItem('Pay factor', buildCountText(lineDetail.factor)),
  ]
  if (lineDetail.payroll_run?.type === RUN_TYPE_OFF_CYCLE) return baseItems
  return [...baseItems, ...buildTimekeepingItems(lineDetail.timekeeping)]
}

export function buildMissingEmployeeRows(run) {
  if (!Array.isArray(run?.missing_employees)) return []
  return run.missing_employees.map((missing) => ({
    key: `missing-${missing.employee?.id}`,
    employeeName: formatEmployeeName(missing.employee),
    employeeNo: missing.employee?.employee_no ?? '',
    previousText: formatLedgerAmount(missing.previous_net_pay),
  }))
}

export function buildAdjustmentRows(adjustments) {
  if (!Array.isArray(adjustments)) return []
  return adjustments.map((adjustment) => ({
    key: `adjustment-${adjustment.id}`,
    id: adjustment.id,
    employeeName: formatEmployeeName(adjustment.employee),
    typeText: buildPayItemTypeOptionLabel(adjustment.pay_item_type),
    amountText: formatLedgerAmount(adjustment.amount),
    reason: adjustment.reason ?? '',
    enteredBy: adjustment.created_by?.name ?? NO_VALUE_LABEL,
  }))
}

export function buildExclusionRows(exclusions) {
  if (!Array.isArray(exclusions)) return []
  return exclusions.map((exclusion) => ({
    key: `exclusion-${exclusion.id}`,
    id: exclusion.id,
    employeeName: formatEmployeeName(exclusion.employee),
    reason: exclusion.reason ?? '',
    enteredBy: exclusion.created_by?.name ?? NO_VALUE_LABEL,
  }))
}
