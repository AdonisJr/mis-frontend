import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { isLockedPeriod } from '@/utils/dtrDisplay.js'
import { RUN_TYPE_OFF_CYCLE, RUN_TYPE_REGULAR } from '@/utils/payrollRunDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'
import { normalizeSearchText } from '@/utils/studentSearch.js'
import { findRequestEmployeeErrors, findRequestReasonErrors } from '@/utils/timeCorrectionForm.js'

export const PERIOD_REQUIRED_MESSAGE = 'Choose a pay period.'
export const PERIOD_LOCKED_MESSAGE = 'This pay period is already in payroll.'
export const PAY_DATE_INVALID_MESSAGE = 'Enter a valid pay date.'
export const EMPLOYEES_REQUIRED_MESSAGE = 'Choose at least one employee.'

const EMPLOYEE_IDS_KEY = 'employee_ids'
const EMPLOYEE_IDS_ITEM_PREFIX = 'employee_ids.'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createRunForm() {
  return { type: RUN_TYPE_REGULAR, pay_period_id: '', pay_period_status: '', pay_date: '', employee_ids: [] }
}

export function applySelectedPeriod(runForm, period) {
  if (!period) return { ...runForm, pay_period_id: '', pay_period_status: '' }
  return { ...runForm, pay_period_id: String(period.id), pay_period_status: period.status }
}

function findRegularErrors(runForm) {
  if (toRecordId(runForm.pay_period_id) === null) return { pay_period_id: [PERIOD_REQUIRED_MESSAGE] }
  if (isLockedPeriod({ status: runForm.pay_period_status })) return { pay_period_id: [PERIOD_LOCKED_MESSAGE] }
  return {}
}

function findOffCycleErrors(runForm) {
  const offCycleErrors = {}
  if (!isRealIsoDate(toText(runForm.pay_date))) offCycleErrors.pay_date = [PAY_DATE_INVALID_MESSAGE]
  if (!Array.isArray(runForm.employee_ids) || runForm.employee_ids.length === 0) {
    offCycleErrors.employee_ids = [EMPLOYEES_REQUIRED_MESSAGE]
  }
  return offCycleErrors
}

export function findRunFormErrors(runForm) {
  if (runForm?.type === RUN_TYPE_OFF_CYCLE) return findOffCycleErrors(runForm)
  return findRegularErrors(runForm ?? {})
}

export function buildRunPayload(runForm) {
  if (runForm.type === RUN_TYPE_OFF_CYCLE) {
    return {
      type: RUN_TYPE_OFF_CYCLE,
      pay_date: toText(runForm.pay_date),
      employee_ids: runForm.employee_ids.map(toRecordId),
    }
  }
  return { type: RUN_TYPE_REGULAR, pay_period_id: toRecordId(runForm.pay_period_id) }
}

export function toggleEmployeeId(employeeIds, employeeIdText) {
  if (employeeIds.includes(employeeIdText)) return employeeIds.filter((employeeId) => employeeId !== employeeIdText)
  return [...employeeIds, employeeIdText]
}

export function filterEmployeeOptions(employeeOptions, searchText) {
  const searchKey = normalizeSearchText(searchText).toLowerCase()
  if (searchKey === '') return employeeOptions
  return employeeOptions.filter((option) => option.label.toLowerCase().includes(searchKey))
}

function isEmployeeIdsKey(fieldKey) {
  return fieldKey === EMPLOYEE_IDS_KEY || fieldKey.startsWith(EMPLOYEE_IDS_ITEM_PREFIX)
}

export function readEmployeeIdsError(fieldErrors) {
  if (fieldErrors === null || typeof fieldErrors !== 'object') return ''
  const errorKey = Object.keys(fieldErrors).find(isEmployeeIdsKey)
  const firstMessage = errorKey === undefined ? '' : fieldErrors[errorKey]?.[0]
  return typeof firstMessage === 'string' ? firstMessage : ''
}

export function findExclusionErrors(reasonForm) {
  return { ...findRequestEmployeeErrors(reasonForm), ...findRequestReasonErrors(reasonForm) }
}

export function buildExclusionPayload(reasonForm) {
  return { employee_id: toRecordId(reasonForm.employee_id), reason: toText(reasonForm.reason) }
}

export function buildCancelPayload(reasonForm) {
  return { reason: toText(reasonForm.reason) }
}

export function createReasonForm(employeeIdText) {
  return { employee_id: toIdText(employeeIdText), reason: '' }
}
