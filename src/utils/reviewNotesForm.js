import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { REQUIRED_MESSAGE } from '@/utils/hrEmployeeForm.js'
import { SCORE_VALUES } from '@/utils/performanceScore.js'

export const OBSERVER_MAX_LENGTH = 150
export const CLASS_LABEL_MAX_LENGTH = 150
export const OBSERVATION_NOTES_MAX_LENGTH = 5000
export const GOALS_MAX = 20
export const GOAL_MAX_LENGTH = 500
const DATE_MESSAGE = 'Enter a valid date.'
const FUTURE_DATE_MESSAGE = 'The observation date cannot be in the future.'
const SCORE_MESSAGE = 'Choose a score from 1 to 5.'

// renderable error keys; a trailing * matches every key with that prefix
export const OBSERVATION_FIELD_KEYS = Object.freeze(['observed_on', 'observer_name', 'class_label', 'score', 'notes'])
export const GOAL_FIELD_KEYS = Object.freeze(['goals', 'goals.*'])

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function buildLengthMessage(maxLength) {
  return `Must be ${maxLength} characters or fewer.`
}

export function createObservationForm(todayIso) {
  return { observed_on: todayIso, observer_name: '', class_label: '', score: '', notes: '' }
}

export function buildFormFromObservation(observation) {
  return {
    observed_on: observation.observed_on ?? '',
    observer_name: observation.observer_name ?? '',
    class_label: observation.class_label ?? '',
    score: Number.isInteger(observation.score) ? String(observation.score) : '',
    notes: observation.notes ?? '',
  }
}

function findRequiredTextError(fieldValue, maxLength) {
  const fieldText = toText(fieldValue)
  if (fieldText === '') return [REQUIRED_MESSAGE]
  if (fieldText.length > maxLength) return [buildLengthMessage(maxLength)]
  return null
}

function findDateError(observedOn, todayIso) {
  if (!isRealIsoDate(observedOn)) return [DATE_MESSAGE]
  if (observedOn > todayIso) return [FUTURE_DATE_MESSAGE]
  return null
}

export function findObservationErrors(observationForm, todayIso) {
  const fieldChecks = {
    observed_on: findDateError(observationForm.observed_on, todayIso),
    observer_name: findRequiredTextError(observationForm.observer_name, OBSERVER_MAX_LENGTH),
    class_label: findRequiredTextError(observationForm.class_label, CLASS_LABEL_MAX_LENGTH),
    score: SCORE_VALUES.includes(toText(observationForm.score)) ? null : [SCORE_MESSAGE],
    notes: toText(observationForm.notes).length > OBSERVATION_NOTES_MAX_LENGTH ? [buildLengthMessage(OBSERVATION_NOTES_MAX_LENGTH)] : null,
  }
  return Object.fromEntries(Object.entries(fieldChecks).filter(([, fieldError]) => fieldError !== null))
}

export function buildObservationPayload(observationForm) {
  const notesText = toText(observationForm.notes)
  return {
    observed_on: observationForm.observed_on,
    observer_name: toText(observationForm.observer_name),
    class_label: toText(observationForm.class_label),
    score: Number(toText(observationForm.score)),
    notes: notesText === '' ? null : notesText,
  }
}

export function createGoalsForm(review) {
  const sortedGoals = [...(review?.goals ?? [])].sort((firstGoal, secondGoal) => firstGoal.sort_order - secondGoal.sort_order)
  return { goals: sortedGoals.map((goal) => goal.body ?? '') }
}

export function addGoal(goalsForm) {
  if (goalsForm.goals.length >= GOALS_MAX) return goalsForm
  return { goals: [...goalsForm.goals, ''] }
}

export function removeGoal(goalsForm, goalIndex) {
  return { goals: goalsForm.goals.filter((_goal, index) => index !== goalIndex) }
}

export function findGoalErrors(goalsForm) {
  const goalErrors = {}
  goalsForm.goals.forEach((goalText, goalIndex) => {
    const goalError = findRequiredTextError(goalText, GOAL_MAX_LENGTH)
    if (goalError !== null) goalErrors[`goals.${goalIndex}`] = goalError
  })
  return goalErrors
}

export function buildGoalsPayload(goalsForm) {
  return { goals: goalsForm.goals.map(toText) }
}
