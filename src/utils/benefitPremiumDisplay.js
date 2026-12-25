import { formatCentsAsAmount, formatPeso, toCents } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const NO_RATE_TEXT = 'No rate in force'

const PART_SEPARATOR = ' · '

export function formatPremiumAmount(amountText) {
  return formatPeso(amountText)
}

export function formatSharePercent(percentText) {
  const cents = toCents(percentText)
  return cents === null ? NO_VALUE_LABEL : `${formatCentsAsAmount(cents)}%`
}

export function buildRateSummaryText(rate) {
  if (!rate) return NO_RATE_TEXT
  return [
    `${formatPremiumAmount(rate.member_premium)} per member`,
    `${formatPremiumAmount(rate.dependent_premium)} per dependent`,
  ].join(PART_SEPARATOR)
}

export function buildShareSplitText(rate) {
  if (!rate) return ''
  return [
    `Employer ${formatSharePercent(rate.employer_share_percent)}`,
    `Employee ${formatSharePercent(rate.employee_share_percent)}`,
  ].join(PART_SEPARATOR)
}

// be computes every share; a null figure means no rate was in force
export function buildShareTexts(shareSource) {
  return {
    monthlyPremiumText: formatPremiumAmount(shareSource?.monthly_premium),
    employeeShareText: formatPremiumAmount(shareSource?.employee_share),
    employerShareText: formatPremiumAmount(shareSource?.employer_share),
  }
}
