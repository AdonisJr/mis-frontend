import { REASON_MAX_LENGTH } from '@/utils/closeoutForm.js'

export const CLOSE_STAGE_CONFIRM = 'confirm'
export const CLOSE_STAGE_BLOCKED = 'blocked'
export const CLOSE_STAGE_WARNED = 'warned'

export const REASON_ERROR_KEYS = Object.freeze(['reason'])
export const REASON_REQUIRED_MESSAGE = 'Enter a reason.'
export const REASON_LENGTH_MESSAGE = `The reason must be at most ${REASON_MAX_LENGTH} characters.`
export const REASON_ACTION_REOPEN = 'reopen'
export const REASON_ACTION_UNDO = 'undo'

const HTTP_UNPROCESSABLE_ENTITY = 422

export function buildClosePayload(periodRow, isWarningAcknowledged) {
  const closePayload = { year: periodRow.year, month: periodRow.month }
  if (isWarningAcknowledged === true) closePayload.acknowledge_warnings = true
  return closePayload
}

function buildRefusalItem(refusalItem, itemIndex) {
  return { key: `${refusalItem.code}-${itemIndex}`, code: refusalItem.code, text: refusalItem.message || refusalItem.code }
}

export function readCloseRefusal(error) {
  const responseData = error?.response?.data
  if (error?.response?.status !== HTTP_UNPROCESSABLE_ENTITY) return null
  if (!Array.isArray(responseData?.blockers) || !Array.isArray(responseData?.warnings)) return null
  return {
    message: responseData.message,
    blockers: responseData.blockers.map(buildRefusalItem),
    warnings: responseData.warnings.map(buildRefusalItem),
  }
}

export function pickCloseStage(closeRefusal) {
  return closeRefusal.blockers.length > 0 ? CLOSE_STAGE_BLOCKED : CLOSE_STAGE_WARNED
}

export function findReasonError(reasonText) {
  const trimmedReason = typeof reasonText === 'string' ? reasonText.trim() : ''
  if (trimmedReason === '') return REASON_REQUIRED_MESSAGE
  return trimmedReason.length > REASON_MAX_LENGTH ? REASON_LENGTH_MESSAGE : ''
}

export function buildReopenAction(periodRow) {
  return {
    kind: REASON_ACTION_REOPEN,
    year: periodRow.year,
    month: periodRow.month,
    title: 'Reopen month',
    prompt: `Reopen ${periodRow.label}? Entries dated in it can be posted again.`,
    confirmLabel: 'Reopen month',
    successMessage: `${periodRow.label} reopened.`,
  }
}

export function buildUndoAction(year) {
  return {
    kind: REASON_ACTION_UNDO,
    year,
    month: null,
    title: 'Undo year-end close',
    prompt: `Undo the ${year} year-end close? A reversal dated Dec 31, ${year} will be posted.`,
    confirmLabel: 'Undo year-end close',
    successMessage: `${year} year-end close undone.`,
  }
}

export function buildReasonPayload(reasonAction, reasonText) {
  const trimmedReason = reasonText.trim()
  if (reasonAction.kind === REASON_ACTION_UNDO) return { year: reasonAction.year, reason: trimmedReason }
  return { year: reasonAction.year, month: reasonAction.month, reason: trimmedReason }
}

export function buildYearEndPayload(year) {
  return { year }
}
