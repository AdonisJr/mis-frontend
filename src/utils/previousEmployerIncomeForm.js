import { findYearError, parseYearText } from '@/utils/accountingPeriodDisplay.js'
import { AMOUNT_MAX_CENTS, formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'

export const EMPLOYER_NAME_MAX_LENGTH = 150
export const EMPLOYER_TIN_MAX_LENGTH = 20
export const INCOME_AMOUNT_FIELDS = Object.freeze(['taxable_compensation', 'non_taxable_compensation', 'tax_withheld'])
export const EMPLOYER_NAME_REQUIRED_MESSAGE = 'Enter the previous employer name.'
export const EMPLOYER_NAME_LENGTH_MESSAGE = 'The employer name may not be longer than 150 characters.'
export const EMPLOYER_TIN_LENGTH_MESSAGE = 'The TIN may not be longer than 20 characters.'
export const INCOME_AMOUNT_MESSAGE = 'Enter an amount from 0.00.'

const ZERO_AMOUNT_TEXT = '0.00'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toAmountText(amountValue) {
  const amountCents = toCents(toText(amountValue))
  return amountCents === null ? '' : formatCentsAsAmount(amountCents)
}

export function createPreviousEmployerIncomeForm(yearText) {
  return {
    year: yearText,
    employer_name: '',
    employer_tin: '',
    taxable_compensation: '',
    non_taxable_compensation: ZERO_AMOUNT_TEXT,
    tax_withheld: ZERO_AMOUNT_TEXT,
  }
}

export function buildFormFromPreviousEmployerIncome(income) {
  return {
    year: toText(income?.year),
    employer_name: toText(income?.employer_name),
    employer_tin: toText(income?.employer_tin),
    taxable_compensation: toText(income?.taxable_compensation),
    non_taxable_compensation: toText(income?.non_taxable_compensation),
    tax_withheld: toText(income?.tax_withheld),
  }
}

function isValidAmount(amountText) {
  const amountCents = toCents(toText(amountText))
  return amountCents !== null && amountCents <= AMOUNT_MAX_CENTS
}

function findNameErrors(incomeForm) {
  const nameText = toText(incomeForm.employer_name)
  if (nameText === '') return { employer_name: [EMPLOYER_NAME_REQUIRED_MESSAGE] }
  if (nameText.length > EMPLOYER_NAME_MAX_LENGTH) return { employer_name: [EMPLOYER_NAME_LENGTH_MESSAGE] }
  return {}
}

export function findPreviousEmployerIncomeErrors(incomeForm) {
  const incomeErrors = { ...findNameErrors(incomeForm ?? {}) }
  const yearMessage = findYearError(toText(incomeForm?.year))
  if (yearMessage !== '') incomeErrors.year = [yearMessage]
  if (toText(incomeForm?.employer_tin).length > EMPLOYER_TIN_MAX_LENGTH) incomeErrors.employer_tin = [EMPLOYER_TIN_LENGTH_MESSAGE]
  for (const amountField of INCOME_AMOUNT_FIELDS) {
    if (!isValidAmount(incomeForm?.[amountField])) incomeErrors[amountField] = [INCOME_AMOUNT_MESSAGE]
  }
  return incomeErrors
}

export function buildPreviousEmployerIncomePayload(incomeForm) {
  const tinText = toText(incomeForm.employer_tin)
  return {
    year: parseYearText(toText(incomeForm.year)),
    employer_name: toText(incomeForm.employer_name),
    employer_tin: tinText === '' ? null : tinText,
    taxable_compensation: toAmountText(incomeForm.taxable_compensation),
    non_taxable_compensation: toAmountText(incomeForm.non_taxable_compensation),
    tax_withheld: toAmountText(incomeForm.tax_withheld),
  }
}
