export const DOCUMENT_TYPE_NAME_MAX_LENGTH = 150
export const DOCUMENT_TYPE_DESCRIPTION_MAX_LENGTH = 1000
export const NAME_REQUIRED_MESSAGE = 'Name is required.'
export const NAME_TOO_LONG_MESSAGE = `Name must be ${DOCUMENT_TYPE_NAME_MAX_LENGTH} characters or fewer.`
export const DESCRIPTION_TOO_LONG_MESSAGE = `Description must be ${DOCUMENT_TYPE_DESCRIPTION_MAX_LENGTH} characters or fewer.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createEmptyHrDocumentTypeForm() {
  return { name: '', description: '', is_employee_visible: false }
}

export function buildFormFromHrDocumentType(documentType) {
  if (documentType === null || typeof documentType !== 'object') return createEmptyHrDocumentTypeForm()
  return {
    name: documentType.name ?? '',
    description: documentType.description ?? '',
    is_employee_visible: documentType.is_employee_visible === true,
  }
}

export function findHrDocumentTypeFormErrors(formValues) {
  const documentTypeErrors = {}
  const nameText = toText(formValues?.name)
  if (nameText === '') documentTypeErrors.name = [NAME_REQUIRED_MESSAGE]
  if (nameText.length > DOCUMENT_TYPE_NAME_MAX_LENGTH) documentTypeErrors.name = [NAME_TOO_LONG_MESSAGE]
  if (toText(formValues?.description).length > DOCUMENT_TYPE_DESCRIPTION_MAX_LENGTH) {
    documentTypeErrors.description = [DESCRIPTION_TOO_LONG_MESSAGE]
  }
  return documentTypeErrors
}

export function buildHrDocumentTypePayload(formValues) {
  const descriptionText = toText(formValues.description)
  return {
    name: toText(formValues.name),
    description: descriptionText === '' ? null : descriptionText,
    is_employee_visible: formValues.is_employee_visible === true,
  }
}
