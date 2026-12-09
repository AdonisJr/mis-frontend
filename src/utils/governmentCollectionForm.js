import { DATE_INVALID_MESSAGE, findBusinessDateError } from '@/utils/closeoutForm.js'
import { LINE_STATUS_OPEN } from '@/utils/governmentClaimDisplay.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { formatCentsAsAmount, formatPesoFromCents, sumCents, toCents } from '@/utils/moneyDisplay.js'
import { AMOUNT_INVALID_MESSAGE, PAYMENT_REFERENCE_MAX_LENGTH } from '@/utils/paymentForm.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const COLLECTION_REFERENCE_MAX_LENGTH = PAYMENT_REFERENCE_MAX_LENGTH
export const COLLECTION_REMARKS_MAX_LENGTH = 500

export const COLLECTION_DATE_FUTURE_MESSAGE = 'The collection date cannot be in the future.'
export const COLLECTION_REFERENCE_REQUIRED_MESSAGE = 'Enter the check, LDDAP or bank reference.'
export const COLLECTION_REFERENCE_LENGTH_MESSAGE = `Reference no. must be at most ${COLLECTION_REFERENCE_MAX_LENGTH} characters.`
export const COLLECTION_REMARKS_LENGTH_MESSAGE = `Remarks must be at most ${COLLECTION_REMARKS_MAX_LENGTH} characters.`
export const PICK_AT_LEAST_ONE_LINE_MESSAGE = 'Pick at least one open line.'

const LINE_IDS_FIELD = 'line_ids'

function toTrimmedText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toFieldErrors(fieldMessages) {
  return Object.fromEntries(
    Object.entries(fieldMessages)
      .filter(([, fieldMessage]) => fieldMessage !== '')
      .map(([fieldKey, fieldMessage]) => [fieldKey, [fieldMessage]]),
  )
}

export function buildOverOpenMessage(openCents) {
  return `The amount exceeds the claim's open amount of ${formatPesoFromCents(openCents)}.`
}

export function buildMismatchMessage(selectedCents) {
  return `The amount must equal the selected lines' total of ${formatPesoFromCents(selectedCents)}.`
}

export function createCollectionForm(todayIso, defaultBankAccountId) {
  return {
    collectionDate: todayIso,
    amount: '',
    referenceNo: '',
    bankAccountId: toIdText(defaultBankAccountId),
    remarks: '',
    selectedLineIds: [],
  }
}

export function listOpenLines(claim) {
  if (!Array.isArray(claim?.lines)) return []
  return claim.lines
    .filter((claimLine) => claimLine.status === LINE_STATUS_OPEN)
    .sort((firstLine, secondLine) => firstLine.id - secondLine.id)
    .map((claimLine) => ({
      lineId: claimLine.id,
      studentName: formatEnrollmentStudentName(claimLine.student),
      claimedCents: toCents(claimLine.claimed_amount) ?? 0,
    }))
}

export function preselectOldestLines(openLines, amountText) {
  const amountCents = toCents(amountText)
  if (amountCents === null || amountCents === 0) return []
  const selectedLineIds = []
  let runningCents = 0
  for (const openLine of openLines) {
    if (runningCents + openLine.claimedCents > amountCents) continue
    runningCents += openLine.claimedCents
    selectedLineIds.push(openLine.lineId)
  }
  return selectedLineIds
}

export function toggleAllocatedLine(selectedLineIds, lineId) {
  if (selectedLineIds.includes(lineId)) return selectedLineIds.filter((selectedId) => selectedId !== lineId)
  return [...selectedLineIds, lineId]
}

function computeSelectedCents(openLines, selectedLineIds) {
  const selectedCents = openLines
    .filter((openLine) => selectedLineIds.includes(openLine.lineId))
    .map((openLine) => openLine.claimedCents)
  return sumCents(selectedCents) ?? 0
}

export function computeAllocation(openLines, collectionForm) {
  const amountCents = toCents(collectionForm.amount)
  const selectedCents = computeSelectedCents(openLines, collectionForm.selectedLineIds)
  const openCents = sumCents(openLines.map((openLine) => openLine.claimedCents)) ?? 0
  return {
    amountCents,
    selectedCents,
    openCents,
    differenceCents: amountCents === null ? null : amountCents - selectedCents,
  }
}

export function buildAllocationPreviewRows(openLines, selectedLineIds) {
  return openLines.map((openLine) => ({
    key: openLine.lineId,
    lineId: openLine.lineId,
    studentName: openLine.studentName,
    amountText: formatPesoFromCents(openLine.claimedCents),
    isSelected: selectedLineIds.includes(openLine.lineId),
  }))
}

function findCollectionDateError(dateText, todayIso) {
  const dateError = findBusinessDateError(dateText, todayIso)
  if (dateError === '') return ''
  return dateError === DATE_INVALID_MESSAGE ? DATE_INVALID_MESSAGE : COLLECTION_DATE_FUTURE_MESSAGE
}

function findReferenceError(referenceText) {
  const trimmedReference = toTrimmedText(referenceText)
  if (trimmedReference === '') return COLLECTION_REFERENCE_REQUIRED_MESSAGE
  return trimmedReference.length > COLLECTION_REFERENCE_MAX_LENGTH ? COLLECTION_REFERENCE_LENGTH_MESSAGE : ''
}

export function findCollectionHeaderErrors(collectionForm, todayIso) {
  return toFieldErrors({
    collection_date: findCollectionDateError(collectionForm?.collectionDate, todayIso),
    reference_no: findReferenceError(collectionForm?.referenceNo),
    remarks: toTrimmedText(collectionForm?.remarks).length > COLLECTION_REMARKS_MAX_LENGTH ? COLLECTION_REMARKS_LENGTH_MESSAGE : '',
  })
}

function findAmountError(allocation) {
  if (allocation.amountCents === null || allocation.amountCents === 0) return AMOUNT_INVALID_MESSAGE
  if (allocation.amountCents > allocation.openCents) return buildOverOpenMessage(allocation.openCents)
  return allocation.amountCents === allocation.selectedCents ? '' : buildMismatchMessage(allocation.selectedCents)
}

export function findAllocationErrors(collectionForm, openLines) {
  const allocation = computeAllocation(openLines, collectionForm)
  return toFieldErrors({
    amount: findAmountError(allocation),
    [LINE_IDS_FIELD]: collectionForm.selectedLineIds.length === 0 ? PICK_AT_LEAST_ONE_LINE_MESSAGE : '',
  })
}

function listPayloadLineIds(collectionForm, openLines) {
  return openLines
    .filter((openLine) => collectionForm.selectedLineIds.includes(openLine.lineId))
    .map((openLine) => openLine.lineId)
}

export function buildCollectionPayload(collectionForm, openLines) {
  const bankAccountId = toRecordId(collectionForm.bankAccountId)
  const trimmedRemarks = toTrimmedText(collectionForm.remarks)
  const collectionPayload = {
    collection_date: collectionForm.collectionDate,
    amount: formatCentsAsAmount(toCents(collectionForm.amount)),
    reference_no: toTrimmedText(collectionForm.referenceNo),
    remarks: trimmedRemarks === '' ? null : trimmedRemarks,
    line_ids: listPayloadLineIds(collectionForm, openLines),
  }
  if (bankAccountId !== null) collectionPayload.bank_account_id = bankAccountId
  return collectionPayload
}

export function buildLineIdErrorIndex(collectionForm, openLines) {
  const errorIndex = {}
  listPayloadLineIds(collectionForm, openLines).forEach((lineId, payloadIndex) => {
    errorIndex[lineId] = payloadIndex
  })
  return errorIndex
}
