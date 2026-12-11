import { findRequirementFileError } from '@/utils/studentRequirementForm.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const DOCUMENT_REMARKS_MAX_LENGTH = 1000
export const DOCUMENT_TYPE_REQUIRED_MESSAGE = 'Choose a document type.'
export const EXPIRY_ORDER_MESSAGE = 'The expiry date cannot be before the issue date.'
export const REMARKS_TOO_LONG_MESSAGE = `Remarks must be ${DOCUMENT_REMARKS_MAX_LENGTH} characters or fewer.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toTextOrNull(fieldValue) {
  const fieldText = toText(fieldValue)
  return fieldText === '' ? null : fieldText
}

export function createEmployeeDocumentForm() {
  return { hr_document_type_id: '', issue_date: '', expiry_date: '', remarks: '', file: null }
}

export function findEmployeeDocumentErrors(documentForm) {
  const documentErrors = {}
  const issueDate = toText(documentForm?.issue_date)
  const expiryDate = toText(documentForm?.expiry_date)
  const fileError = findRequirementFileError(documentForm?.file)
  if (toIdText(documentForm?.hr_document_type_id) === '') documentErrors.hr_document_type_id = [DOCUMENT_TYPE_REQUIRED_MESSAGE]
  if (issueDate !== '' && expiryDate !== '' && expiryDate < issueDate) documentErrors.expiry_date = [EXPIRY_ORDER_MESSAGE]
  if (toText(documentForm?.remarks).length > DOCUMENT_REMARKS_MAX_LENGTH) documentErrors.remarks = [REMARKS_TOO_LONG_MESSAGE]
  if (fileError !== '') documentErrors.file = [fileError]
  return documentErrors
}

export function buildEmployeeDocumentForm(documentForm) {
  return {
    hr_document_type_id: toRecordId(documentForm.hr_document_type_id),
    issue_date: toTextOrNull(documentForm.issue_date),
    expiry_date: toTextOrNull(documentForm.expiry_date),
    remarks: toTextOrNull(documentForm.remarks),
    file: documentForm.file,
  }
}
