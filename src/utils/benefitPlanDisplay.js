import { buildRateSummaryText, buildShareSplitText, formatPremiumAmount, formatSharePercent } from '@/utils/benefitPremiumDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { EMPLOYMENT_TYPE_OPTIONS, getOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { normalizeSearchText } from '@/utils/studentSearch.js'
import { BENEFIT_PLAN_DETAIL_ROUTE_NAME } from '@/routeNames.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors be BenefitPlan::TYPES
export const BENEFIT_PLAN_TYPE_OPTIONS = freezeEntries([
  { value: 'hmo', label: 'HMO' },
  { value: 'group_life', label: 'Group life' },
  { value: 'group_accident', label: 'Group accident' },
  { value: 'retirement_fund', label: 'Retirement fund' },
  { value: 'other', label: 'Other' },
])

export const BENEFIT_PLAN_COLUMNS = freezeEntries([
  { key: 'plan', label: 'Plan' },
  { key: 'type', label: 'Type' },
  { key: 'eligibility', label: 'Eligibility' },
  { key: 'rate', label: 'Current rate' },
  { key: 'enrollees', label: 'Active enrollees' },
  { key: 'state', label: 'Status' },
])

export const RATE_COLUMNS = freezeEntries([
  { key: 'effective_from', label: 'Effective from' },
  { key: 'member', label: 'Member premium' },
  { key: 'dependent', label: 'Dependent premium' },
  { key: 'employer', label: 'Employer share' },
  { key: 'employee', label: 'Employee share' },
  { key: 'state', label: 'In force' },
])

const ACTIVE_PLAN_CHIP = Object.freeze({ label: 'Active', colorClass: 'bg-success-soft text-success' })
const INACTIVE_PLAN_CHIP = Object.freeze({ label: 'Inactive', colorClass: 'bg-neutral-soft text-neutral' })
const IN_FORCE_CHIP = Object.freeze({ label: 'In force', colorClass: 'bg-success-soft text-success' })
const INACTIVE_SUFFIX = ' (inactive)'
const PLAN_LABEL_SEPARATOR = ' — '
const TYPE_SEPARATOR = ', '
const PART_SEPARATOR = ' · '
const NO_MINIMUM_TEXT = 'No minimum service'
const STATUS_ACTIVE = 'active'
const STATUS_INACTIVE = 'inactive'
const DEACTIVATE_ACTION = 'deactivate'

export function getPlanTypeLabel(type) {
  return getOptionLabel(BENEFIT_PLAN_TYPE_OPTIONS, type)
}

export function getPlanStateChip(plan) {
  return plan?.is_active === true ? ACTIVE_PLAN_CHIP : INACTIVE_PLAN_CHIP
}

export function formatPlanLabel(plan) {
  if (!plan) return ''
  const planName = [plan.provider, plan.name].join(PLAN_LABEL_SEPARATOR)
  return plan.is_active === false ? planName + INACTIVE_SUFFIX : planName
}

function formatServiceText(serviceMonths) {
  if (!serviceMonths) return NO_MINIMUM_TEXT
  return `${serviceMonths} ${serviceMonths === 1 ? 'month' : 'months'} of service`
}

export function formatEligibilityText(plan) {
  const employmentTypes = Array.isArray(plan?.eligible_employment_types) ? plan.eligible_employment_types : []
  const typeText = employmentTypes.map((type) => getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, type)).join(TYPE_SEPARATOR)
  return [typeText, formatServiceText(plan?.min_service_months)].join(PART_SEPARATOR)
}

function buildPlanRow(plan) {
  return {
    id: plan.id,
    plan: formatPlanLabel(plan),
    provider: plan.provider,
    name: plan.name,
    to: { name: BENEFIT_PLAN_DETAIL_ROUTE_NAME, params: { planId: String(plan.id) } },
    type: getPlanTypeLabel(plan.type),
    eligibility: formatEligibilityText(plan),
    rate: buildRateSummaryText(plan.current_rate),
    enrollees: String(plan.active_enrollment_count),
    state: getPlanStateChip(plan),
    actionRecord: { is_active: plan.is_active, is_used: plan.active_enrollment_count > 0 },
    record: plan,
  }
}

export function buildPlanRows(plans) {
  return Array.isArray(plans) ? plans.map(buildPlanRow) : []
}

export function createPlanFilters() {
  return { search: '', status: '' }
}

function matchesSearch(planRow, searchText) {
  return [planRow.provider, planRow.name].some((fieldText) => fieldText.toLowerCase().includes(searchText))
}

function matchesStatus(planRow, status) {
  if (status === STATUS_ACTIVE) return planRow.record.is_active === true
  if (status === STATUS_INACTIVE) return planRow.record.is_active === false
  return true
}

export function filterPlanRows(planRows, planFilters) {
  const searchText = normalizeSearchText(planFilters.search).toLowerCase()
  return planRows.filter((planRow) => matchesSearch(planRow, searchText) && matchesStatus(planRow, planFilters.status))
}

export function buildPlanInfoRows(plan) {
  return [
    { label: 'Type', value: getPlanTypeLabel(plan.type) },
    { label: 'Coverage period', value: plan.coverage_period || NO_VALUE_LABEL },
    { label: 'Eligibility', value: formatEligibilityText(plan) },
    { label: 'Active enrollees', value: String(plan.active_enrollment_count) },
    { label: 'Current rate', value: buildRateSummaryText(plan.current_rate) },
    { label: 'Share split', value: buildShareSplitText(plan.current_rate) || NO_VALUE_LABEL },
  ]
}

export function buildRateRows(plan) {
  const rates = Array.isArray(plan?.rates) ? plan.rates : []
  return rates.map((rate) => ({
    id: rate.id,
    effective_from: formatDisplayDate(rate.effective_from),
    member: formatPremiumAmount(rate.member_premium),
    dependent: formatPremiumAmount(rate.dependent_premium),
    employer: formatSharePercent(rate.employer_share_percent),
    employee: formatSharePercent(rate.employee_share_percent),
    state: rate.id === plan.current_rate?.id ? IN_FORCE_CHIP : null,
  }))
}

export function buildPlanConfirmMessage(plan, planAction) {
  if (!plan) return ''
  if (planAction === DEACTIVATE_ACTION) return `Deactivate ${formatPlanLabel(plan)}? No new enrollments can be made in it.`
  return `Delete ${formatPlanLabel(plan)}? This cannot be undone.`
}

export function buildPlanOptions(plans) {
  if (!Array.isArray(plans)) return []
  return plans.map((plan) => ({ value: String(plan.id), label: formatPlanLabel(plan) }))
}
