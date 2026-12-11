export const SEPARATION_REASON_MAX_LENGTH = 500
export const HIRE_DATE_REQUIRED_MESSAGE = 'Set the hire date first.'
export const SEPARATION_DATE_REQUIRED_MESSAGE = 'The separation date is required.'
export const SEPARATION_DATE_ORDER_MESSAGE = 'The separation date cannot be before the hire date.'
export const SEPARATION_REASON_REQUIRED_MESSAGE = 'The reason is required.'
export const SEPARATION_REASON_TOO_LONG_MESSAGE = `The reason must be ${SEPARATION_REASON_MAX_LENGTH} characters or fewer.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createSeparationForm(todayIso) {
  return { separation_date: todayIso, separation_reason: '' }
}

function findReasonErrors(separationForm) {
  const reasonText = toText(separationForm?.separation_reason)
  if (reasonText === '') return { separation_reason: [SEPARATION_REASON_REQUIRED_MESSAGE] }
  if (reasonText.length > SEPARATION_REASON_MAX_LENGTH) return { separation_reason: [SEPARATION_REASON_TOO_LONG_MESSAGE] }
  return {}
}

function findDateErrors(separationForm, hireDate) {
  const separationDate = toText(separationForm?.separation_date)
  if (separationDate === '') return { separation_date: [SEPARATION_DATE_REQUIRED_MESSAGE] }
  if (separationDate < hireDate) return { separation_date: [SEPARATION_DATE_ORDER_MESSAGE] }
  return {}
}

export function findSeparationErrors(separationForm, hireDate) {
  const reasonErrors = findReasonErrors(separationForm)
  if (toText(hireDate) === '') return { separation_date: [HIRE_DATE_REQUIRED_MESSAGE], ...reasonErrors }
  return { ...findDateErrors(separationForm, hireDate), ...reasonErrors }
}

export function buildSeparationPayload(separationForm) {
  return {
    separation_date: toText(separationForm.separation_date),
    separation_reason: toText(separationForm.separation_reason),
  }
}
