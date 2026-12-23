import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { RUN_PURPOSE_FINAL_PAY, RUN_PURPOSE_THIRTEENTH_MONTH } from '@/utils/payrollRunDisplay.js'
import { EMPLOYEES_REQUIRED_MESSAGE, PAY_DATE_INVALID_MESSAGE } from '@/utils/payrollRunForm.js'
import { toRecordId } from '@/utils/sectionForm.js'

export const PART_PERCENT_MIN = 1
export const PART_PERCENT_MAX = 99
export const PART_PERCENT_MESSAGE = 'Enter a whole percent from 1 to 99, or leave it blank for the full amount.'
// mirrors be FinalPay BEFORE_SEPARATION_MESSAGE
export const BEFORE_SEPARATION_MESSAGE = 'The pay date cannot be before the separation date.'

const PERCENT_PATTERN = /^\d+$/

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createYearEndRunForm(payDateIso) {
  return { pay_date: payDateIso, employee_ids: [], percent: '' }
}

export function parsePartPercent(percentText) {
  const trimmedPercent = toText(percentText)
  if (trimmedPercent === '') return null
  if (!PERCENT_PATTERN.test(trimmedPercent)) return Number.NaN
  const percentNumber = Number(trimmedPercent)
  const isInRange = percentNumber >= PART_PERCENT_MIN && percentNumber <= PART_PERCENT_MAX
  return isInRange ? percentNumber : Number.NaN
}

export function findYearEndRunErrors(runForm, purpose) {
  const runErrors = {}
  if (!isRealIsoDate(toText(runForm?.pay_date))) runErrors.pay_date = [PAY_DATE_INVALID_MESSAGE]
  const needsEmployees = purpose !== RUN_PURPOSE_FINAL_PAY
  if (needsEmployees && (!Array.isArray(runForm?.employee_ids) || runForm.employee_ids.length === 0)) {
    runErrors.employee_ids = [EMPLOYEES_REQUIRED_MESSAGE]
  }
  if (purpose === RUN_PURPOSE_THIRTEENTH_MONTH && Number.isNaN(parsePartPercent(runForm?.percent))) {
    runErrors.percent = [PART_PERCENT_MESSAGE]
  }
  return runErrors
}

export function findFinalPayDateError(runForm, separationDate) {
  const payDate = toText(runForm?.pay_date)
  if (!isRealIsoDate(payDate) || !isRealIsoDate(toText(separationDate))) return ''
  return payDate < separationDate ? BEFORE_SEPARATION_MESSAGE : ''
}

export function buildThirteenthMonthRunPayload(runForm) {
  return {
    pay_date: toText(runForm.pay_date),
    percent: parsePartPercent(runForm.percent),
    employee_ids: runForm.employee_ids.map(toRecordId),
  }
}

export function buildAnnualizationRunPayload(runForm) {
  return { pay_date: toText(runForm.pay_date), employee_ids: runForm.employee_ids.map(toRecordId) }
}

export function buildFinalPayRunPayload(runForm) {
  return { pay_date: toText(runForm.pay_date) }
}

export function listUsableOptionIds(pickerOptions) {
  if (!Array.isArray(pickerOptions)) return []
  return pickerOptions.filter((option) => option.isUsable === true).map((option) => option.value)
}
