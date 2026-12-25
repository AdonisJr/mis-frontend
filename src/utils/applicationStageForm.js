export const STAGE_NOTE_MAX_LENGTH = 500
export const STAGE_REQUIRED_MESSAGE = 'Choose the next stage.'
const NOTE_TOO_LONG_MESSAGE = `The note must be ${STAGE_NOTE_MAX_LENGTH} characters or fewer.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createStageMoveForm() {
  return { stage: '', note: '' }
}

export function findStageMoveErrors(moveForm, moveTargets) {
  const moveErrors = {}
  if (!Array.isArray(moveTargets) || !moveTargets.includes(moveForm.stage)) moveErrors.stage = [STAGE_REQUIRED_MESSAGE]
  if (toText(moveForm.note).length > STAGE_NOTE_MAX_LENGTH) moveErrors.note = [NOTE_TOO_LONG_MESSAGE]
  return moveErrors
}

export function buildStageMovePayload(moveForm) {
  const noteText = toText(moveForm.note)
  return { stage: moveForm.stage, note: noteText === '' ? null : noteText }
}
