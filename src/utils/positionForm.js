import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const POSITION_TITLE_MAX_LENGTH = 150
export const TITLE_REQUIRED_MESSAGE = 'Title is required.'
export const TITLE_TOO_LONG_MESSAGE = `Title must be ${POSITION_TITLE_MAX_LENGTH} characters or fewer.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createEmptyPositionForm() {
  return { title: '', department_id: '' }
}

export function buildFormFromPosition(position) {
  if (position === null || typeof position !== 'object') return createEmptyPositionForm()
  return { title: position.title ?? '', department_id: toIdText(position.department?.id) }
}

export function findPositionFormErrors(formValues) {
  const titleText = toText(formValues?.title)
  if (titleText === '') return { title: [TITLE_REQUIRED_MESSAGE] }
  if (titleText.length > POSITION_TITLE_MAX_LENGTH) return { title: [TITLE_TOO_LONG_MESSAGE] }
  return {}
}

export function buildPositionPayload(formValues) {
  return { title: toText(formValues.title), department_id: toRecordId(formValues.department_id) }
}
