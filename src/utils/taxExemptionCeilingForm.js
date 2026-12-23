import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { AMOUNT_MAX_CENTS, formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { CEILING_KEY_OPTIONS } from '@/utils/thirteenthMonthDisplay.js'

export const CEILING_KEY_MESSAGE = 'Choose an exemption.'
export const CEILING_AMOUNT_MESSAGE = 'Enter an amount above 0.00.'
export const CEILING_DATE_MESSAGE = 'Enter a valid effective date.'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createTaxExemptionCeilingForm() {
  return { key: CEILING_KEY_OPTIONS[0].value, amount: '', effective_from: '' }
}

export function findTaxExemptionCeilingErrors(ceilingForm) {
  const ceilingErrors = {}
  const amountCents = toCents(toText(ceilingForm?.amount))
  if (!CEILING_KEY_OPTIONS.some((option) => option.value === ceilingForm?.key)) ceilingErrors.key = [CEILING_KEY_MESSAGE]
  if (amountCents === null || amountCents <= 0 || amountCents > AMOUNT_MAX_CENTS) ceilingErrors.amount = [CEILING_AMOUNT_MESSAGE]
  if (!isRealIsoDate(toText(ceilingForm?.effective_from))) ceilingErrors.effective_from = [CEILING_DATE_MESSAGE]
  return ceilingErrors
}

export function buildTaxExemptionCeilingPayload(ceilingForm) {
  return {
    key: ceilingForm.key,
    amount: formatCentsAsAmount(toCents(toText(ceilingForm.amount))),
    effective_from: toText(ceilingForm.effective_from),
  }
}
