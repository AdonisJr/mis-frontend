import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { AMOUNT_BASIS_OPTIONS, CUTOFF_EVERY, listCutOffOptions } from '@/utils/recurringItemDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

// mirrors be StoreJournalEntryRequest::AMOUNT_MAX = '999999999.99'
export const PAY_AMOUNT_MAX_CENTS = 99999999999

export const AMOUNT_INVALID_MESSAGE = 'Enter an amount above 0 with at most 2 decimals.'
export const TYPE_REQUIRED_MESSAGE = 'Choose a type.'
export const BASIS_INVALID_MESSAGE = 'Choose an amount basis.'
export const CUTOFF_INVALID_MESSAGE = 'This cut-off is not available for the pay schedule on the start date.'
export const START_DATE_INVALID_MESSAGE = 'Enter a valid start date.'
export const END_DATE_INVALID_MESSAGE = 'Enter a valid end date.'
export const LOCKED_END_DATE_MESSAGE = 'The end date cannot be before the last payroll that used this item.'
export const END_DATE_ORDER_MESSAGE = 'The end date must be on or after the start date.'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function findAmountError(amountText) {
  const amountCents = toCents(toText(amountText))
  const isValidAmount = amountCents !== null && amountCents > 0 && amountCents <= PAY_AMOUNT_MAX_CENTS
  return isValidAmount ? null : AMOUNT_INVALID_MESSAGE
}

export function createEmptyRecurringItemForm(todayIso) {
  return {
    pay_item_type_id: '',
    amount: '',
    amount_basis: 'per_period',
    cutoff: CUTOFF_EVERY,
    start_date: todayIso,
    end_date: '',
  }
}

export function buildFormFromRecurringItem(recurringItem) {
  return {
    pay_item_type_id: toIdText(recurringItem.pay_item_type?.id),
    amount: recurringItem.amount ?? '',
    amount_basis: recurringItem.amount_basis ?? 'per_period',
    cutoff: recurringItem.cutoff ?? CUTOFF_EVERY,
    start_date: recurringItem.start_date ?? '',
    end_date: recurringItem.end_date ?? '',
  }
}

function findDateErrors(itemForm) {
  const startDate = toText(itemForm?.start_date)
  const endDate = toText(itemForm?.end_date)
  if (!isRealIsoDate(startDate)) return { start_date: [START_DATE_INVALID_MESSAGE] }
  if (endDate === '') return {}
  if (!isRealIsoDate(endDate)) return { end_date: [END_DATE_INVALID_MESSAGE] }
  return endDate < startDate ? { end_date: [END_DATE_ORDER_MESSAGE] } : {}
}

function findChoiceErrors(itemForm, frequency) {
  const choiceErrors = {}
  if (toRecordId(itemForm?.pay_item_type_id) === null) choiceErrors.pay_item_type_id = [TYPE_REQUIRED_MESSAGE]
  if (!AMOUNT_BASIS_OPTIONS.some((option) => option.value === itemForm?.amount_basis)) choiceErrors.amount_basis = [BASIS_INVALID_MESSAGE]
  if (!listCutOffOptions(frequency).some((option) => option.value === itemForm?.cutoff)) choiceErrors.cutoff = [CUTOFF_INVALID_MESSAGE]
  return choiceErrors
}

export function findRecurringItemErrors(itemForm, frequency) {
  const amountMessage = findAmountError(itemForm?.amount)
  const amountErrors = amountMessage === null ? {} : { amount: [amountMessage] }
  return { ...findChoiceErrors(itemForm, frequency), ...amountErrors, ...findDateErrors(itemForm) }
}

export function buildRecurringItemPayload(itemForm) {
  const endDate = toText(itemForm.end_date)
  return {
    pay_item_type_id: toRecordId(itemForm.pay_item_type_id),
    amount: formatCentsAsAmount(toCents(toText(itemForm.amount))),
    amount_basis: itemForm.amount_basis,
    cutoff: itemForm.cutoff,
    start_date: toText(itemForm.start_date),
    end_date: endDate === '' ? null : endDate,
  }
}

export function findLockedItemErrors(itemForm, minEndDate) {
  const endDate = toText(itemForm?.end_date)
  if (endDate === '') return {}
  if (!isRealIsoDate(endDate)) return { end_date: [END_DATE_INVALID_MESSAGE] }
  const isTooEarly = typeof minEndDate === 'string' && endDate < minEndDate
  return isTooEarly ? { end_date: [LOCKED_END_DATE_MESSAGE] } : {}
}

export function buildLockedItemPayload(recurringItem, endDateText) {
  return buildRecurringItemPayload({ ...buildFormFromRecurringItem(recurringItem), end_date: endDateText })
}
