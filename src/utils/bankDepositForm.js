import { findBusinessDateError } from '@/utils/closeoutForm.js'
import { formatCentsAsAmount, formatPesoFromCents, sumCents, toCents } from '@/utils/moneyDisplay.js'
import { PAYMENT_REFERENCE_MAX_LENGTH } from '@/utils/paymentForm.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const SLIP_REFERENCE_MAX_LENGTH = PAYMENT_REFERENCE_MAX_LENGTH
export const DEPOSIT_CLOSEOUTS_MAX = 20
export const DEPOSIT_REMARKS_MAX_LENGTH = 500

export const PICK_AT_LEAST_ONE_MESSAGE = 'Pick at least one verified day-end.'
export const PICK_AT_MOST_MESSAGE = `Pick at most ${DEPOSIT_CLOSEOUTS_MAX} days per deposit.`
export const LINE_AMOUNT_INVALID_MESSAGE = 'Enter an amount with up to 2 decimals.'
export const LINE_EMPTY_MESSAGE = 'Enter a cash or check amount above zero.'
export const SLIP_REQUIRED_MESSAGE = 'Enter the validated slip number.'
export const SLIP_LENGTH_MESSAGE = `The slip number must be at most ${SLIP_REFERENCE_MAX_LENGTH} characters.`
export const REMARKS_LENGTH_MESSAGE = `The remarks must be at most ${DEPOSIT_REMARKS_MAX_LENGTH} characters.`

const CLOSEOUTS_FIELD = 'closeouts'

function toTrimmedText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function readLineCents(amountText) {
  if (toTrimmedText(amountText) === '') return 0
  return toCents(amountText)
}

export function createBankDepositForm(todayIso, defaultBankAccountId) {
  return {
    deposit_date: todayIso,
    bank_account_id: toIdText(defaultBankAccountId),
    slip_reference: '',
    remarks: '',
    lines: {},
  }
}

function buildPrefilledLine(closeoutRow) {
  return {
    cash: formatCentsAsAmount(toCents(closeoutRow.remaining_cash_amount) ?? 0),
    check: formatCentsAsAmount(toCents(closeoutRow.remaining_check_amount) ?? 0),
  }
}

export function toggleCloseoutLine(depositForm, closeoutRow) {
  const nextLines = { ...depositForm.lines }
  if (Object.hasOwn(nextLines, closeoutRow.id)) {
    delete nextLines[closeoutRow.id]
  } else {
    nextLines[closeoutRow.id] = buildPrefilledLine(closeoutRow)
  }
  return { ...depositForm, lines: nextLines }
}

export function applyLineCashChange(depositLine, cashText) {
  return { ...depositLine, cash: String(cashText ?? '') }
}

export function applyLineCheckChange(depositLine, checkText) {
  return { ...depositLine, check: String(checkText ?? '') }
}

export function listSelectedLines(depositForm, closeoutRows) {
  if (!Array.isArray(closeoutRows)) return []
  return closeoutRows
    .filter((closeoutRow) => Object.hasOwn(depositForm.lines, closeoutRow.id))
    .map((closeoutRow) => ({
      closeoutId: closeoutRow.id,
      cash: depositForm.lines[closeoutRow.id].cash,
      check: depositForm.lines[closeoutRow.id].check,
      remainingCents: toCents(closeoutRow.remaining_amount) ?? 0,
    }))
}

export function buildLineErrorIndex(selectedLines) {
  const errorIndex = {}
  selectedLines.forEach((selectedLine, lineIndex) => {
    errorIndex[selectedLine.closeoutId] = lineIndex
  })
  return errorIndex
}

function buildOverCapMessage(remainingCents) {
  return `At most ${formatPesoFromCents(remainingCents)} can be deposited from this day.`
}

function findAmountError(selectedLine) {
  const cashCents = readLineCents(selectedLine.cash)
  const checkCents = readLineCents(selectedLine.check)
  if (cashCents === null || checkCents === null) return ''
  const totalCents = cashCents + checkCents
  if (totalCents === 0) return LINE_EMPTY_MESSAGE
  return totalCents > selectedLine.remainingCents ? buildOverCapMessage(selectedLine.remainingCents) : ''
}

function findLineErrors(selectedLine, lineIndex) {
  const keyPrefix = `${CLOSEOUTS_FIELD}.${lineIndex}`
  const lineErrors = {}
  if (readLineCents(selectedLine.cash) === null) lineErrors[`${keyPrefix}.cash_amount`] = [LINE_AMOUNT_INVALID_MESSAGE]
  if (readLineCents(selectedLine.check) === null) lineErrors[`${keyPrefix}.check_amount`] = [LINE_AMOUNT_INVALID_MESSAGE]
  const amountError = findAmountError(selectedLine)
  if (amountError !== '') lineErrors[`${keyPrefix}.amount`] = [amountError]
  return lineErrors
}

export function findDepositLineErrors(selectedLines) {
  if (selectedLines.length === 0) return { [CLOSEOUTS_FIELD]: [PICK_AT_LEAST_ONE_MESSAGE] }
  if (selectedLines.length > DEPOSIT_CLOSEOUTS_MAX) return { [CLOSEOUTS_FIELD]: [PICK_AT_MOST_MESSAGE] }
  return Object.assign({}, ...selectedLines.map(findLineErrors))
}

function findSlipError(slipText) {
  const trimmedSlip = toTrimmedText(slipText)
  if (trimmedSlip === '') return SLIP_REQUIRED_MESSAGE
  return trimmedSlip.length > SLIP_REFERENCE_MAX_LENGTH ? SLIP_LENGTH_MESSAGE : ''
}

export function findDepositHeaderErrors(depositForm, todayIso) {
  const fieldMessages = {
    deposit_date: findBusinessDateError(depositForm?.deposit_date, todayIso),
    slip_reference: findSlipError(depositForm?.slip_reference),
    remarks: toTrimmedText(depositForm?.remarks).length > DEPOSIT_REMARKS_MAX_LENGTH ? REMARKS_LENGTH_MESSAGE : '',
  }
  return Object.fromEntries(
    Object.entries(fieldMessages)
      .filter(([, fieldMessage]) => fieldMessage !== '')
      .map(([fieldKey, fieldMessage]) => [fieldKey, [fieldMessage]]),
  )
}

function buildLinePayload(selectedLine) {
  return {
    cashier_closeout_id: toRecordId(selectedLine.closeoutId),
    cash_amount: formatCentsAsAmount(readLineCents(selectedLine.cash) ?? 0),
    check_amount: formatCentsAsAmount(readLineCents(selectedLine.check) ?? 0),
  }
}

export function buildBankDepositPayload(depositForm, selectedLines) {
  const bankAccountId = toRecordId(depositForm.bank_account_id)
  const trimmedRemarks = toTrimmedText(depositForm.remarks)
  const depositPayload = {
    deposit_date: depositForm.deposit_date,
    slip_reference: toTrimmedText(depositForm.slip_reference),
    remarks: trimmedRemarks === '' ? null : trimmedRemarks,
    closeouts: selectedLines.map(buildLinePayload),
  }
  if (bankAccountId !== null) depositPayload.bank_account_id = bankAccountId
  return depositPayload
}

export function computeDepositTotals(selectedLines) {
  const cashCents = sumCents(selectedLines.map((selectedLine) => readLineCents(selectedLine.cash) ?? 0)) ?? 0
  const checkCents = sumCents(selectedLines.map((selectedLine) => readLineCents(selectedLine.check) ?? 0)) ?? 0
  return { cashCents, checkCents, totalCents: cashCents + checkCents }
}
