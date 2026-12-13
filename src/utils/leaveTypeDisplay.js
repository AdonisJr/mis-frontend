import { EMPLOYMENT_TYPE_OPTIONS, SEX_OPTIONS, getOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import { formatLeaveDays, getPaidChip } from '@/utils/leaveDisplay.js'
import { getActiveChip } from '@/utils/requirementTypeDisplay.js'

const PART_SEPARATOR = ' · '
const LIST_SEPARATOR = ', '
const EVERYONE_TEXT = 'Everyone'
const NO_ACCRUAL_TEXT = 'No accrual'
const NO_CARRY_OVER_TEXT = 'No carry-over'
const ALL_UNUSED_TEXT = 'All unused days'
const STATUTORY_CHIP = Object.freeze({ label: 'Statutory', colorClass: 'bg-neutral-soft text-neutral' })

// mirrors be LeaveType accrual methods
export const ACCRUAL_METHOD_OPTIONS = Object.freeze([
  Object.freeze({ value: 'none', label: 'No accrual' }),
  Object.freeze({ value: 'yearly', label: 'Yearly (1 Jan)' }),
  Object.freeze({ value: 'monthly', label: 'Monthly (1st)' }),
])
const ACCRUAL_ADVERBS = Object.freeze({ yearly: 'yearly', monthly: 'monthly' })

export const LEAVE_TYPE_COLUMNS = Object.freeze(
  [
    { key: 'code', label: 'Code' },
    { key: 'name', label: 'Name' },
    { key: 'paid', label: 'Pay' },
    { key: 'eligibility', label: 'Eligibility' },
    { key: 'accrual', label: 'Accrual' },
    { key: 'carry_over', label: 'Carry-over' },
    { key: 'status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

function listEligibilityParts(leaveType) {
  const eligibilityParts = []
  if (leaveType.eligible_sex) eligibilityParts.push(`${getOptionLabel(SEX_OPTIONS, leaveType.eligible_sex)} only`)
  const employmentTypes = leaveType.eligible_employment_types
  if (Array.isArray(employmentTypes) && employmentTypes.length > 0) {
    eligibilityParts.push(employmentTypes.map((typeValue) => getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, typeValue)).join(LIST_SEPARATOR))
  }
  if (Number(leaveType.min_service_months) > 0) eligibilityParts.push(`${leaveType.min_service_months}+ months of service`)
  if (leaveType.requires_confirmation === true) eligibilityParts.push('HR confirms')
  return eligibilityParts
}

export function formatEligibility(leaveType) {
  const eligibilityParts = listEligibilityParts(leaveType ?? {})
  return eligibilityParts.length === 0 ? EVERYONE_TEXT : eligibilityParts.join(PART_SEPARATOR)
}

export function formatAccrual(leaveType) {
  const accrualAdverb = ACCRUAL_ADVERBS[leaveType?.accrual_method]
  if (!accrualAdverb) return NO_ACCRUAL_TEXT
  const capText = leaveType.accrual_cap_days ? `, cap ${formatLeaveDays(leaveType.accrual_cap_days)}` : ''
  return `${formatLeaveDays(leaveType.accrual_days)} ${accrualAdverb}${capText}`
}

function formatExpiry(expiryMonths) {
  if (!expiryMonths) return ''
  return `, expires after ${expiryMonths} ${Number(expiryMonths) === 1 ? 'month' : 'months'}`
}

export function formatCarryOver(leaveType) {
  if (leaveType?.is_carry_over_allowed !== true) return NO_CARRY_OVER_TEXT
  const limitText = leaveType.carry_over_max_days ? `Up to ${formatLeaveDays(leaveType.carry_over_max_days)}` : ALL_UNUSED_TEXT
  return limitText + formatExpiry(leaveType.carry_over_expiry_months)
}

export function formatPerRequestLimit(leaveType) {
  if (!leaveType?.max_days_per_request) return ''
  return `Up to ${formatLeaveDays(leaveType.max_days_per_request)} per request`
}

export function buildLeaveTypeRows(types) {
  if (!Array.isArray(types)) return []
  return types.map((leaveType) => ({
    id: leaveType.id,
    code: leaveType.code,
    name: leaveType.name,
    paidChip: getPaidChip(leaveType.is_paid),
    eligibility: formatEligibility(leaveType),
    accrual: formatPerRequestLimit(leaveType) || formatAccrual(leaveType),
    carry_over: formatCarryOver(leaveType),
    activeChip: getActiveChip(leaveType.is_active),
    statutoryChip: leaveType.is_statutory === true ? STATUTORY_CHIP : null,
    leaveType,
  }))
}

export function buildLeaveTypeOptions(types) {
  if (!Array.isArray(types)) return []
  return types
    .filter((leaveType) => leaveType.is_active === true)
    .map((leaveType) => ({
      value: String(leaveType.id),
      label: `${leaveType.code}${PART_SEPARATOR}${leaveType.name}`,
      isHalfDayAllowed: leaveType.is_half_day_allowed === true,
      isPaid: leaveType.is_paid === true,
      requiresConfirmation: leaveType.requires_confirmation === true,
      maxDaysPerRequest: leaveType.max_days_per_request ?? null,
    }))
}

export function buildBalanceTypeOptions(types) {
  return buildLeaveTypeOptions(types).filter((typeOption) => typeOption.isPaid && typeOption.maxDaysPerRequest === null)
}

export function buildLeaveTypeDeleteMessage(leaveType) {
  return `Delete the leave type ${leaveType?.name}? This cannot be undone.`
}
