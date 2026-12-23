import { VOUCHER_METHOD_CASH, VOUCHER_METHOD_OPTIONS } from '@/utils/disbursementVoucherDisplay.js'
import { computeVoucherTotals, findWithholdingError } from '@/utils/disbursementVoucherTotals.js'
import { findDefaultBankAccountId } from '@/utils/bankDepositDisplay.js'
import { INACTIVE_SUFFIX, listAccountOptions } from '@/utils/journalEntryDisplay.js'
import { JOURNAL_AMOUNT_MAX_CENTS } from '@/utils/journalLineGrid.js'
import { formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { PAYMENT_REFERENCE_MAX_LENGTH } from '@/utils/paymentForm.js'
import { REMITTANCE_AGENCY_OPTIONS } from '@/utils/remittanceDueDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export { INACTIVE_SUFFIX }
// mirrors DisbursementVoucher::MAX_LINES and the Store request limits
export const VOUCHER_LINES_MIN = 1
export const VOUCHER_LINES_MAX = 50
export const PARTICULARS_MAX_LENGTH = 500
export const VOUCHER_REFERENCE_MAX_LENGTH = PAYMENT_REFERENCE_MAX_LENGTH
export const LINE_DESCRIPTION_MAX_LENGTH = 255
export const ATC_CODE_MAX_LENGTH = 10
export const CASH_PURPOSE = 'cash_cash'
export const LINE_ACCOUNT_TYPES = Object.freeze(['expense', 'asset', 'liability'])

const SOURCE_ACCOUNT_TYPE = 'asset'
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const PAYEE_REQUIRED_MESSAGE = 'Choose a payee.'
const DATE_INVALID_MESSAGE = 'Enter a valid date.'
const DATE_FUTURE_MESSAGE = 'The voucher date cannot be in the future.'
const PARTICULARS_REQUIRED_MESSAGE = 'Enter the particulars.'
const PARTICULARS_LENGTH_MESSAGE = `Particulars must be at most ${PARTICULARS_MAX_LENGTH} characters.`
const REFERENCE_LENGTH_MESSAGE = `Reference no. must be at most ${VOUCHER_REFERENCE_MAX_LENGTH} characters.`
const METHOD_REQUIRED_MESSAGE = 'Choose a payment method.'
const ATC_LENGTH_MESSAGE = `The ATC code must be at most ${ATC_CODE_MAX_LENGTH} characters.`
const LINES_COUNT_MESSAGE = 'A voucher needs 1 to 50 lines.'
const LINE_ACCOUNT_REQUIRED_MESSAGE = 'Choose an account.'
const LINE_AMOUNT_MESSAGE = 'Enter an amount greater than zero with up to 2 decimals.'
const LINE_AMOUNT_MAX_MESSAGE = 'The amount must be at most 999,999,999.99.'
const LINE_DESCRIPTION_MESSAGE = `The description must be at most ${LINE_DESCRIPTION_MAX_LENGTH} characters.`
const LINES_ERROR_KEY = 'lines'
const REMITTANCE_MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/
const REMITTANCE_AGENCY_MESSAGE = 'Choose the agency this line remits.'
const REMITTANCE_MONTH_REQUIRED_MESSAGE = 'Enter the month this line remits, as YYYY-MM.'
const REMITTANCE_MONTH_FORMAT_MESSAGE = 'Enter the month as YYYY-MM.'

function toTrimmedText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toNullableText(fieldValue) {
  const trimmedText = toTrimmedText(fieldValue)
  return trimmedText === '' ? null : trimmedText
}

export function isRealIsoDate(dateText) {
  if (!ISO_DATE_PATTERN.test(dateText)) return false
  const parsedDate = new Date(`${dateText}T00:00:00Z`)
  return !Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().startsWith(dateText)
}

export function createEmptyVoucherLine() {
  return { account_id: '', description: '', amount: '', remittance_agency: '', remittance_month: '' }
}

export function createEmptyVoucherForm(todayIso) {
  return {
    payeeId: '',
    voucherDate: todayIso,
    particulars: '',
    referenceNo: '',
    paymentMethod: VOUCHER_METHOD_OPTIONS[0].value,
    sourceAccountId: '',
    isSourceAccountTouched: false,
    withholdingAmount: '',
    atcCode: '',
    lines: [createEmptyVoucherLine()],
  }
}

function buildFormLine(storedLine) {
  return {
    account_id: toIdText(storedLine?.account?.id),
    description: storedLine?.description ?? '',
    amount: storedLine?.amount ?? '',
    remittance_agency: storedLine?.remittance_agency ?? '',
    remittance_month: storedLine?.remittance_month ?? '',
  }
}

export function buildFormFromVoucher(voucher) {
  const formLines = (voucher?.lines ?? []).map(buildFormLine)
  return {
    payeeId: toIdText(voucher?.payee?.id),
    voucherDate: voucher?.voucher_date ?? '',
    particulars: voucher?.particulars ?? '',
    referenceNo: voucher?.reference_no ?? '',
    paymentMethod: voucher?.payment_method ?? '',
    sourceAccountId: toIdText(voucher?.source_account?.id),
    isSourceAccountTouched: true,
    withholdingAmount: voucher?.withholding_tax_amount ?? '',
    atcCode: voucher?.atc_code ?? '',
    lines: formLines.length === 0 ? [createEmptyVoucherLine()] : formLines,
  }
}

function canPrefillFirstLine(voucherForm, payee) {
  const defaultAccount = payee?.default_expense_account
  if (defaultAccount === null || defaultAccount === undefined || defaultAccount.is_active === false) return false
  return toRecordId(voucherForm.lines[0]?.account_id) === null
}

export function applyPayeeChange(voucherForm, payee) {
  const nextForm = { ...voucherForm, payeeId: toIdText(payee?.id) }
  if (!canPrefillFirstLine(voucherForm, payee)) return nextForm
  const [firstLine, ...otherLines] = voucherForm.lines
  nextForm.lines = [{ ...firstLine, account_id: String(payee.default_expense_account.id) }, ...otherLines]
  return nextForm
}

export function applyPaymentMethodChange(voucherForm, nextMethod) {
  return { ...voucherForm, paymentMethod: nextMethod }
}

export function applyDefaultSourceAccount(voucherForm, defaultAccountId) {
  if (voucherForm.isSourceAccountTouched) return voucherForm
  return { ...voucherForm, sourceAccountId: toIdText(defaultAccountId) }
}

export function applySourceAccountPick(voucherForm, accountId) {
  return { ...voucherForm, sourceAccountId: toIdText(accountId), isSourceAccountTouched: true }
}

export function findDefaultSourceAccountId(postingMappings, paymentMethod) {
  if (paymentMethod !== VOUCHER_METHOD_CASH) return findDefaultBankAccountId(postingMappings)
  const mappingList = Array.isArray(postingMappings) ? postingMappings : []
  const cashMapping = mappingList.find((postingMapping) => postingMapping?.purpose === CASH_PURPOSE)
  return toRecordId(cashMapping?.account?.id)
}

export function canAddVoucherLine(lines) {
  return Array.isArray(lines) && lines.length < VOUCHER_LINES_MAX
}

export function canRemoveVoucherLine(lines) {
  return Array.isArray(lines) && lines.length > VOUCHER_LINES_MIN
}

export function appendVoucherLine(lines) {
  if (!canAddVoucherLine(lines)) return lines
  return [...lines, createEmptyVoucherLine()]
}

export function removeVoucherLineAt(lines, lineIndex) {
  if (!canRemoveVoucherLine(lines)) return lines
  if (!Number.isInteger(lineIndex) || lineIndex < 0 || lineIndex >= lines.length) return lines
  return lines.filter((_line, index) => index !== lineIndex)
}

export function listLineAccounts(accounts) {
  if (!Array.isArray(accounts)) return []
  return accounts.filter((account) => LINE_ACCOUNT_TYPES.includes(account.type) && account.is_contra !== true)
}

export function listSourceAccounts(accounts) {
  if (!Array.isArray(accounts)) return []
  return accounts.filter((account) => account.type === SOURCE_ACCOUNT_TYPE && account.is_contra !== true)
}

// an unchanged stale source account is kept by the backend on edit, so the select must still show it
export function listSourceAccountOptions(sourceAccounts, currentAccount) {
  const accountList = Array.isArray(sourceAccounts) ? sourceAccounts : []
  const isCurrentMissing =
    currentAccount !== null &&
    typeof currentAccount === 'object' &&
    !accountList.some((account) => account.id === currentAccount.id)
  return listAccountOptions(isCurrentMissing ? [...accountList, currentAccount] : accountList)
}

function findDateError(dateValue, todayIso) {
  const dateText = toTrimmedText(dateValue)
  if (!isRealIsoDate(dateText)) return DATE_INVALID_MESSAGE
  return dateText > todayIso ? DATE_FUTURE_MESSAGE : ''
}

function findParticularsError(particularsValue) {
  const particularsText = toTrimmedText(particularsValue)
  if (particularsText === '') return PARTICULARS_REQUIRED_MESSAGE
  return particularsText.length > PARTICULARS_MAX_LENGTH ? PARTICULARS_LENGTH_MESSAGE : ''
}

function collectHeaderMessages(voucherForm, todayIso) {
  const methodKnown = VOUCHER_METHOD_OPTIONS.some((option) => option.value === voucherForm?.paymentMethod)
  const voucherTotals = computeVoucherTotals(voucherForm?.lines, voucherForm?.withholdingAmount)
  return {
    payee_id: toRecordId(voucherForm?.payeeId) === null ? PAYEE_REQUIRED_MESSAGE : '',
    voucher_date: findDateError(voucherForm?.voucherDate, todayIso),
    particulars: findParticularsError(voucherForm?.particulars),
    reference_no: toTrimmedText(voucherForm?.referenceNo).length > VOUCHER_REFERENCE_MAX_LENGTH ? REFERENCE_LENGTH_MESSAGE : '',
    payment_method: methodKnown ? '' : METHOD_REQUIRED_MESSAGE,
    atc_code: toTrimmedText(voucherForm?.atcCode).length > ATC_CODE_MAX_LENGTH ? ATC_LENGTH_MESSAGE : '',
    withholding_tax_amount: findWithholdingError(voucherForm?.withholdingAmount, voucherTotals),
  }
}

function findLineAmountError(amountText) {
  const amountCents = toCents(amountText)
  if (amountCents === null || amountCents === 0) return LINE_AMOUNT_MESSAGE
  return amountCents > JOURNAL_AMOUNT_MAX_CENTS ? LINE_AMOUNT_MAX_MESSAGE : ''
}

export function findRemittanceTagErrors(line) {
  const agencyText = toTrimmedText(line?.remittance_agency)
  const monthText = toTrimmedText(line?.remittance_month)
  const tagErrors = { remittance_agency: '', remittance_month: '' }
  if (agencyText === '' && monthText === '') return tagErrors
  const isAgencyKnown = REMITTANCE_AGENCY_OPTIONS.some((agencyOption) => agencyOption.value === agencyText)
  if (!isAgencyKnown) tagErrors.remittance_agency = REMITTANCE_AGENCY_MESSAGE
  if (monthText === '') tagErrors.remittance_month = REMITTANCE_MONTH_REQUIRED_MESSAGE
  else if (!REMITTANCE_MONTH_PATTERN.test(monthText)) tagErrors.remittance_month = REMITTANCE_MONTH_FORMAT_MESSAGE
  return tagErrors
}

function collectLineMessages(line) {
  return {
    ...findRemittanceTagErrors(line),
    account_id: toRecordId(line?.account_id) === null ? LINE_ACCOUNT_REQUIRED_MESSAGE : '',
    amount: findLineAmountError(line?.amount),
    description: toTrimmedText(line?.description).length > LINE_DESCRIPTION_MAX_LENGTH ? LINE_DESCRIPTION_MESSAGE : '',
  }
}

function findLinesErrors(lines) {
  const lineList = Array.isArray(lines) ? lines : []
  const linesErrors = {}
  if (lineList.length < VOUCHER_LINES_MIN || lineList.length > VOUCHER_LINES_MAX) {
    linesErrors[LINES_ERROR_KEY] = [LINES_COUNT_MESSAGE]
  }
  lineList.forEach((line, lineIndex) => {
    for (const [fieldKey, message] of Object.entries(collectLineMessages(line))) {
      if (message !== '') linesErrors[`lines.${lineIndex}.${fieldKey}`] = [message]
    }
  })
  return linesErrors
}

export function findVoucherFormErrors(voucherForm, todayIso) {
  const formErrors = {}
  for (const [fieldKey, message] of Object.entries(collectHeaderMessages(voucherForm, todayIso))) {
    if (message !== '') formErrors[fieldKey] = [message]
  }
  return { ...formErrors, ...findLinesErrors(voucherForm?.lines) }
}

function buildPayloadLine(formLine) {
  return {
    account_id: toRecordId(formLine.account_id),
    description: toNullableText(formLine.description),
    amount: formatCentsAsAmount(toCents(formLine.amount)),
    remittance_agency: toNullableText(formLine.remittance_agency),
    remittance_month: toNullableText(formLine.remittance_month),
  }
}

export function buildVoucherPayload(voucherForm) {
  const withholdingCents = toTrimmedText(voucherForm.withholdingAmount) === '' ? 0 : toCents(voucherForm.withholdingAmount)
  const voucherPayload = {
    payee_id: toRecordId(voucherForm.payeeId),
    voucher_date: toTrimmedText(voucherForm.voucherDate),
    particulars: toTrimmedText(voucherForm.particulars),
    reference_no: toNullableText(voucherForm.referenceNo),
    payment_method: voucherForm.paymentMethod,
    withholding_tax_amount: formatCentsAsAmount(withholdingCents),
    atc_code: toNullableText(voucherForm.atcCode),
    lines: voucherForm.lines.map(buildPayloadLine),
  }
  const sourceAccountId = toRecordId(voucherForm.sourceAccountId)
  if (sourceAccountId !== null) voucherPayload.source_account_id = sourceAccountId
  return voucherPayload
}
