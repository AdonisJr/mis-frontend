import { describe, it, expect } from 'vitest'
import {
  buildCommentPayload,
  buildNotePayload,
  buildReviewerOptions,
  buildScoredCriteria,
  buildScoresPayload,
  computePreviewScore,
  createScoreForm,
  findCommentErrors,
  findNoteErrors,
  findScoreErrors,
  isEveryCriterionScored,
  listPayloadCriterionIds,
  mapScoreErrors,
} from '@/utils/performanceReviewForm.js'

const REVIEW = {
  sections: [
    {
      id: 1,
      title: 'Teaching',
      criteria: [
        { id: 10, description: 'A', weight: '50.00', score: 4, comment: 'good' },
        { id: 11, description: 'B', weight: '50.00', score: null, comment: null },
      ],
    },
  ],
}

describe('performanceReviewForm', () => {
  it('seeds the score form from the review', () => {
    expect(createScoreForm(REVIEW)).toEqual({
      10: { score: '4', comment: 'good' },
      11: { score: '', comment: '' },
    })
  })

  it('reads scored criteria and whether every one is scored, and previews the score', () => {
    const scoreForm = createScoreForm(REVIEW)
    expect(buildScoredCriteria(REVIEW, scoreForm)).toEqual([
      { weight: '50.00', score: '4' },
      { weight: '50.00', score: '' },
    ])
    expect(isEveryCriterionScored(REVIEW, scoreForm)).toBe(false)
    expect(computePreviewScore(REVIEW, scoreForm)).toBeNull()
    const fullForm = { ...scoreForm, 11: { score: '3', comment: '' } }
    expect(isEveryCriterionScored(REVIEW, fullForm)).toBe(true)
    expect(computePreviewScore(REVIEW, fullForm)).toBe(350)
  })

  it('refuses a comment without a score, a long comment and a score of 6', () => {
    const scoreForm = createScoreForm(REVIEW)
    expect(findScoreErrors(REVIEW, scoreForm)).toEqual({})
    expect(findScoreErrors(REVIEW, { ...scoreForm, 11: { score: '', comment: 'note' } })[11].comment).toEqual([
      'Score this criterion to keep the comment.',
    ])
    expect(findScoreErrors(REVIEW, { ...scoreForm, 10: { score: '4', comment: 'x'.repeat(1001) } })[10].comment).toBeDefined()
    expect(findScoreErrors(REVIEW, { ...scoreForm, 11: { score: '6', comment: '' } })[11].score).toBeDefined()
  })

  it('sends only the scored rows, with numeric scores and null for a blank comment', () => {
    const scoreForm = { 10: { score: '4', comment: ' ' }, 11: { score: '', comment: '' } }
    expect(buildScoresPayload(REVIEW, scoreForm)).toEqual({ scores: [{ criterion_id: 10, score: 4, comment: null }] })
    expect(listPayloadCriterionIds(REVIEW, scoreForm)).toEqual([10])
  })

  it('maps be score errors back to criterion ids through the sent order', () => {
    const serverErrors = { 'scores.1.score': ['bad'], 'scores.0.comment': ['long'], 'scores.5.score': ['x'], scores: ['unknown'] }
    expect(mapScoreErrors(serverErrors, [10, 11])).toEqual({ 11: { score: ['bad'] }, 10: { comment: ['long'] } })
    expect(mapScoreErrors(null, [10])).toEqual({})
  })

  it('lists distinct heads without the reviewee, "No reviewer" first', () => {
    const departments = [
      { name: 'Science', head: { id: 4, first_name: 'Ben', last_name: 'Reyes' } },
      { name: 'Math', head: { id: 4, first_name: 'Ben', last_name: 'Reyes' } },
      { name: 'Arts', head: { id: 9, first_name: 'Ana', last_name: 'Cruz' } },
      { name: 'None', head: null },
    ]
    expect(buildReviewerOptions(departments, 9)).toEqual([
      { value: '', label: 'No reviewer' },
      { value: '4', label: 'Reyes, Ben · Science' },
    ])
    expect(buildReviewerOptions(null, 1)).toEqual([{ value: '', label: 'No reviewer' }])
  })

  it('limits the note to 500 and the comment to 1000, with null payloads when blank', () => {
    expect(findNoteErrors({ note: 'x'.repeat(501) }).note).toBeDefined()
    expect(findNoteErrors({ note: 'x'.repeat(500) })).toEqual({})
    expect(buildNotePayload({ note: '  ' })).toEqual({ note: null })
    expect(buildNotePayload({ note: ' hi ' })).toEqual({ note: 'hi' })
    expect(findCommentErrors({ comment: 'x'.repeat(1001) }).comment).toBeDefined()
    expect(buildCommentPayload({ comment: '' })).toEqual({ comment: null })
  })
})
