// mirrors the backend StudentRequirement::STATUSES
export const REQUIREMENT_STATUSES = Object.freeze(['pending', 'submitted', 'waived'])
export const STATUS_PENDING = 'pending'
export const STATUS_SUBMITTED = 'submitted'
export const STATUS_WAIVED = 'waived'

export const REQUIREMENT_REMARKS_MAX_LENGTH = 1000
export const REQUIREMENT_FILE_MAX_BYTES = 5 * 1024 * 1024
export const REQUIREMENT_FILE_EXTENSIONS = Object.freeze(['pdf', 'jpg', 'jpeg', 'png'])

export const STATUS_INVALID_MESSAGE = 'Choose a status.'
export const WAIVE_REMARK_MESSAGE = 'A remark is required to waive a requirement.'
export const REMARKS_TOO_LONG_MESSAGE = `Remarks must be ${REQUIREMENT_REMARKS_MAX_LENGTH} characters or fewer.`
export const DATE_REQUIRED_MESSAGE = 'The date submitted is required when the requirement is submitted.'
export const FUTURE_DATE_MESSAGE = 'The date submitted cannot be in the future.'
export const FILE_TYPE_MESSAGE = 'Attach a PDF, JPG or PNG file.'
export const FILE_SIZE_MESSAGE = 'The file must be 5 MB or smaller.'
export const FILE_REQUIRED_MESSAGE = 'Choose a file to upload.'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createRequirementItemForm(requirementItem, todayIso) {
  return {
    status: requirementItem?.status ?? STATUS_PENDING,
    date_submitted: requirementItem?.date_submitted ?? todayIso,
    remarks: requirementItem?.remarks ?? '',
    is_original: requirementItem?.is_original === true,
  }
}

function findDateErrors(itemForm, todayIso) {
  if (itemForm.status !== STATUS_SUBMITTED) return {}
  const dateText = toText(itemForm.date_submitted)
  if (dateText === '') return { date_submitted: [DATE_REQUIRED_MESSAGE] }
  // ISO dates compare correctly as strings; today itself is allowed
  if (dateText > todayIso) return { date_submitted: [FUTURE_DATE_MESSAGE] }
  return {}
}

function findRemarkErrors(itemForm) {
  const remarkText = toText(itemForm.remarks)
  if (itemForm.status === STATUS_WAIVED && remarkText === '') return { remarks: [WAIVE_REMARK_MESSAGE] }
  if (remarkText.length > REQUIREMENT_REMARKS_MAX_LENGTH) return { remarks: [REMARKS_TOO_LONG_MESSAGE] }
  return {}
}

export function findRequirementItemErrors(itemForm, todayIso) {
  if (!REQUIREMENT_STATUSES.includes(itemForm?.status)) return { status: [STATUS_INVALID_MESSAGE] }
  return { ...findDateErrors(itemForm, todayIso), ...findRemarkErrors(itemForm) }
}

export function buildRequirementItemPayload(itemForm) {
  const remarkText = toText(itemForm.remarks)
  return {
    status: itemForm.status,
    date_submitted: itemForm.status === STATUS_SUBMITTED ? toText(itemForm.date_submitted) : null,
    remarks: remarkText === '' ? null : remarkText,
    is_original: itemForm.is_original === true,
  }
}

function readExtension(fileName) {
  const dotIndex = fileName.lastIndexOf('.')
  return dotIndex < 0 ? '' : fileName.slice(dotIndex + 1).toLowerCase()
}

export function findRequirementFileError(requirementFile) {
  if (requirementFile === null || requirementFile === undefined) return FILE_REQUIRED_MESSAGE
  const fileName = typeof requirementFile.name === 'string' ? requirementFile.name : ''
  if (!REQUIREMENT_FILE_EXTENSIONS.includes(readExtension(fileName))) return FILE_TYPE_MESSAGE
  if (requirementFile.size > REQUIREMENT_FILE_MAX_BYTES) return FILE_SIZE_MESSAGE
  return ''
}

const HTTP_UNPROCESSABLE_ENTITY = 422

// a 422 that carries field errors (including errors.file for a failed upload or storage failure)
// goes on the item's fields; anything else returns null and is handled as a message-only failure
export function readRequirementFieldErrors(requestError) {
  const response = requestError?.response
  const fieldErrors = response?.data?.errors
  const hasFieldErrors = fieldErrors !== null && typeof fieldErrors === 'object' && !Array.isArray(fieldErrors)
  return response?.status === HTTP_UNPROCESSABLE_ENTITY && hasFieldErrors ? fieldErrors : null
}
