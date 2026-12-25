import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { SCORE_VALUES, computeWeightedScore } from '@/utils/performanceScore.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const COMMENT_MAX_LENGTH = 1000
export const NOTE_MAX_LENGTH = 500
export const NO_REVIEWER_LABEL = 'No reviewer'
const DOT_SEPARATOR = ' · '
const SCORE_MESSAGE = 'Choose a score from 1 to 5.'
const COMMENT_WITHOUT_SCORE_MESSAGE = 'Score this criterion to keep the comment.'

// a bare `scores` key is a state problem, so only the per-row keys are renderable
export const SCORE_FIELD_KEYS = Object.freeze(['scores.*'])
export const REASSIGN_FIELD_KEYS = Object.freeze(['reviewer_employee_id'])
export const NOTE_FIELD_KEYS = Object.freeze(['note'])
export const COMMENT_FIELD_KEYS = Object.freeze(['comment'])

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function buildLengthMessage(maxLength) {
  return `Must be ${maxLength} characters or fewer.`
}

export function listReviewCriteria(review) {
  if (!Array.isArray(review?.sections)) return []
  return review.sections.flatMap((section) => section.criteria ?? [])
}

export function createScoreForm(review) {
  const scoreForm = {}
  for (const criterion of listReviewCriteria(review)) {
    scoreForm[criterion.id] = {
      score: Number.isInteger(criterion.score) ? String(criterion.score) : '',
      comment: criterion.comment ?? '',
    }
  }
  return scoreForm
}

function readFormScore(scoreForm, criterion) {
  return toText(scoreForm?.[criterion.id]?.score)
}

export function buildScoredCriteria(review, scoreForm) {
  return listReviewCriteria(review).map((criterion) => ({
    weight: criterion.weight,
    score: readFormScore(scoreForm, criterion),
  }))
}

export function isEveryCriterionScored(review, scoreForm) {
  const criteria = listReviewCriteria(review)
  if (criteria.length === 0) return false
  return criteria.every((criterion) => SCORE_VALUES.includes(readFormScore(scoreForm, criterion)))
}

export function computePreviewScore(review, scoreForm) {
  return computeWeightedScore(buildScoredCriteria(review, scoreForm))
}

function findCriterionErrors(scoreForm, criterion) {
  const scoreText = readFormScore(scoreForm, criterion)
  const commentText = toText(scoreForm?.[criterion.id]?.comment)
  const criterionErrors = {}
  if (scoreText !== '' && !SCORE_VALUES.includes(scoreText)) criterionErrors.score = [SCORE_MESSAGE]
  if (scoreText === '' && commentText !== '') criterionErrors.comment = [COMMENT_WITHOUT_SCORE_MESSAGE]
  if (commentText.length > COMMENT_MAX_LENGTH) criterionErrors.comment = [buildLengthMessage(COMMENT_MAX_LENGTH)]
  return criterionErrors
}

export function findScoreErrors(review, scoreForm) {
  const scoreErrors = {}
  for (const criterion of listReviewCriteria(review)) {
    const criterionErrors = findCriterionErrors(scoreForm, criterion)
    if (Object.keys(criterionErrors).length > 0) scoreErrors[criterion.id] = criterionErrors
  }
  return scoreErrors
}

function listScoredCriteria(review, scoreForm) {
  return listReviewCriteria(review).filter((criterion) => readFormScore(scoreForm, criterion) !== '')
}

export function buildScoresPayload(review, scoreForm) {
  const scores = listScoredCriteria(review, scoreForm).map((criterion) => {
    const commentText = toText(scoreForm[criterion.id].comment)
    return {
      criterion_id: criterion.id,
      score: Number(readFormScore(scoreForm, criterion)),
      comment: commentText === '' ? null : commentText,
    }
  })
  return { scores }
}

export function listPayloadCriterionIds(review, scoreForm) {
  return listScoredCriteria(review, scoreForm).map((criterion) => criterion.id)
}

export function buildReviewerOptions(departments, revieweeId) {
  const noReviewerOption = { value: '', label: NO_REVIEWER_LABEL }
  if (!Array.isArray(departments)) return [noReviewerOption]
  const seenHeadIds = new Set()
  const headOptions = []
  for (const department of departments) {
    const headId = toRecordId(department.head?.id)
    if (headId === null || headId === toRecordId(revieweeId) || seenHeadIds.has(headId)) continue
    seenHeadIds.add(headId)
    headOptions.push({ value: toIdText(headId), label: `${formatEmployeeName(department.head)}${DOT_SEPARATOR}${department.name}` })
  }
  return [noReviewerOption, ...headOptions]
}

export function findNoteErrors(noteForm) {
  if (toText(noteForm?.note).length > NOTE_MAX_LENGTH) return { note: [buildLengthMessage(NOTE_MAX_LENGTH)] }
  return {}
}

export function buildNotePayload(noteForm) {
  const noteText = toText(noteForm?.note)
  return { note: noteText === '' ? null : noteText }
}

export function findCommentErrors(commentForm) {
  if (toText(commentForm?.comment).length > COMMENT_MAX_LENGTH) return { comment: [buildLengthMessage(COMMENT_MAX_LENGTH)] }
  return {}
}

export function buildCommentPayload(commentForm) {
  const commentText = toText(commentForm?.comment)
  return { comment: commentText === '' ? null : commentText }
}

const SCORE_ERROR_KEY_PATTERN = /^scores\.(?<rowIndex>\d+)\.(?<fieldKey>score|comment|criterion_id)$/

// be numbers scores by their position in the request, so the sent criterion ids map them back to rows
export function mapScoreErrors(serverErrors, payloadCriterionIds) {
  const scoreErrors = {}
  for (const [errorKey, errorMessages] of Object.entries(serverErrors ?? {})) {
    const keyParts = SCORE_ERROR_KEY_PATTERN.exec(errorKey)?.groups
    const criterionId = keyParts ? payloadCriterionIds[Number(keyParts.rowIndex)] : undefined
    if (criterionId === undefined) continue
    const rowField = keyParts.fieldKey === 'comment' ? 'comment' : 'score'
    scoreErrors[criterionId] = { ...scoreErrors[criterionId], [rowField]: errorMessages }
  }
  return scoreErrors
}
