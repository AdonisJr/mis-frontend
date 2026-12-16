import { formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { buildPayItemTypeOptionLabel, listRecurringTypeOptions } from '@/utils/payItemTypeDisplay.js'
import { findAmountError, TYPE_REQUIRED_MESSAGE } from '@/utils/recurringItemForm.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'
import { findRequestEmployeeErrors, findRequestReasonErrors } from '@/utils/timeCorrectionForm.js'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createAdjustmentForm(employeeIdText) {
  return { employee_id: toIdText(employeeIdText), pay_item_type_id: '', amount: '', reason: '' }
}

export function buildFormFromAdjustment(adjustment) {
  return {
    employee_id: toIdText(adjustment?.employee?.id),
    pay_item_type_id: toIdText(adjustment?.pay_item_type?.id),
    amount: adjustment?.amount ?? '',
    reason: adjustment?.reason ?? '',
  }
}

export function findAdjustmentFormErrors(adjustmentForm) {
  const amountMessage = findAmountError(adjustmentForm?.amount)
  const typeErrors = toRecordId(adjustmentForm?.pay_item_type_id) === null ? { pay_item_type_id: [TYPE_REQUIRED_MESSAGE] } : {}
  const amountErrors = amountMessage === null ? {} : { amount: [amountMessage] }
  return {
    ...findRequestEmployeeErrors(adjustmentForm),
    ...typeErrors,
    ...amountErrors,
    ...findRequestReasonErrors(adjustmentForm),
  }
}

export function buildAdjustmentPayload(adjustmentForm) {
  return {
    employee_id: toRecordId(adjustmentForm.employee_id),
    pay_item_type_id: toRecordId(adjustmentForm.pay_item_type_id),
    amount: formatCentsAsAmount(toCents(toText(adjustmentForm.amount))),
    reason: toText(adjustmentForm.reason),
  }
}

function buildTypeOption(payItemType) {
  return { value: String(payItemType.id), label: buildPayItemTypeOptionLabel(payItemType) }
}

export function buildAdjustmentTypeOptions(payItemTypes, ownType) {
  const typeOptions = listRecurringTypeOptions(payItemTypes).map(buildTypeOption)
  if (!ownType || typeOptions.some((option) => option.value === String(ownType.id))) return typeOptions
  return [...typeOptions, buildTypeOption(ownType)]
}
