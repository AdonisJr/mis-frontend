import { describe, it, expect } from 'vitest'
import {
  GOALS_MAX,
  addGoal,
  buildFormFromObservation,
  buildGoalsPayload,
  buildObservationPayload,
  createGoalsForm,
  createObservationForm,
  findGoalErrors,
  findObservationErrors,
  removeGoal,
} from '@/utils/reviewNotesForm.js'

const TODAY = '2026-06-15'

function buildValidObservation() {
  return { observed_on: TODAY, observer_name: 'Ana', class_label: 'Grade 7', score: '4', notes: '' }
}

describe('reviewNotesForm', () => {
  it('accepts today, refuses tomorrow and an impossible date', () => {
    expect(findObservationErrors(buildValidObservation(), TODAY)).toEqual({})
    expect(findObservationErrors({ ...buildValidObservation(), observed_on: '2026-06-16' }, TODAY).observed_on).toBeDefined()
    expect(findObservationErrors({ ...buildValidObservation(), observed_on: '2026-02-30' }, TODAY).observed_on).toBeDefined()
  })

  it('requires the observer, class and score and caps their lengths', () => {
    const blankErrors = findObservationErrors(createObservationForm(TODAY), TODAY)
    expect(Object.keys(blankErrors).sort()).toEqual(['class_label', 'observer_name', 'score'])
    const longErrors = findObservationErrors({ ...buildValidObservation(), observer_name: 'x'.repeat(151), notes: 'n'.repeat(5001) }, TODAY)
    expect(longErrors.observer_name).toBeDefined()
    expect(longErrors.notes).toBeDefined()
  })

  it('refuses a score of blank or 0 and turns 5 into a number', () => {
    expect(findObservationErrors({ ...buildValidObservation(), score: '' }, TODAY).score).toBeDefined()
    expect(findObservationErrors({ ...buildValidObservation(), score: '0' }, TODAY).score).toBeDefined()
    expect(buildObservationPayload({ ...buildValidObservation(), score: '5' }).score).toBe(5)
  })

  it('builds the observation payload and the edit form', () => {
    expect(Object.keys(buildObservationPayload(buildValidObservation()))).toEqual([
      'observed_on',
      'observer_name',
      'class_label',
      'score',
      'notes',
    ])
    expect(buildObservationPayload(buildValidObservation()).notes).toBeNull()
    expect(buildFormFromObservation({ observed_on: TODAY, observer_name: 'A', class_label: 'B', score: 3, notes: null }).score).toBe('3')
  })

  it('seeds goals in sort order, caps at 20 and removes down to none', () => {
    const goalsForm = createGoalsForm({ goals: [{ body: 'second', sort_order: 2 }, { body: 'first', sort_order: 1 }] })
    expect(goalsForm.goals).toEqual(['first', 'second'])
    let fullForm = { goals: [] }
    for (let index = 0; index < GOALS_MAX + 3; index += 1) fullForm = addGoal(fullForm)
    expect(fullForm.goals).toHaveLength(GOALS_MAX)
    expect(removeGoal({ goals: ['a'] }, 0).goals).toEqual([])
  })

  it('refuses a blank or 501-character goal and trims the payload', () => {
    expect(findGoalErrors({ goals: ['ok', ' ', 'x'.repeat(501)] })).toEqual({
      'goals.1': ['This field is required.'],
      'goals.2': ['Must be 500 characters or fewer.'],
    })
    expect(buildGoalsPayload({ goals: [' a ', 'b'] })).toEqual({ goals: ['a', 'b'] })
  })
})
