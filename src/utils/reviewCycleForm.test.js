import { describe, it, expect } from 'vitest'
import {
  addCycleAssignment,
  appendUnmappedPositions,
  buildFormFromReviewCycle,
  buildPositionOptions,
  buildReviewCyclePayload,
  buildTemplateOptions,
  createReviewCycleForm,
  findReviewCycleErrors,
  removeCycleAssignment,
} from '@/utils/reviewCycleForm.js'

function buildValidForm() {
  return {
    ...createReviewCycleForm(),
    name: 'Annual 2026',
    school_year_id: '1',
    period: 'Annual',
    start_date: '2026-06-01',
    due_date: '2026-07-01',
    assignments: [{ review_template_id: '4', position_id: '7', employment_type: '' }],
  }
}

describe('reviewCycleForm', () => {
  it('starts with one blank row and no bulk template', () => {
    const cycleForm = createReviewCycleForm()
    expect(cycleForm.assignments).toEqual([{ review_template_id: '', position_id: '', employment_type: '' }])
    expect(cycleForm.bulk_template_id).toBe('')
  })

  it('round-trips a saved cycle, with a null type as an empty text', () => {
    const cycle = {
      name: 'A',
      school_year: { id: 2 },
      period: 'P',
      start_date: '2026-06-01',
      due_date: '2026-06-02',
      assignments: [{ review_template: { id: 4 }, position: { id: 7 }, employment_type: null }],
    }
    const cycleForm = buildFormFromReviewCycle(cycle)
    expect(cycleForm.school_year_id).toBe('2')
    expect(cycleForm.assignments[0]).toEqual({ review_template_id: '4', position_id: '7', employment_type: '' })
    expect(buildFormFromReviewCycle(null).assignments).toHaveLength(1)
  })

  it('refuses blank fields and over-long name and period', () => {
    expect(Object.keys(findReviewCycleErrors(createReviewCycleForm()))).toEqual(
      expect.arrayContaining(['name', 'period', 'school_year_id', 'start_date', 'due_date']),
    )
    const longForm = { ...buildValidForm(), name: 'x'.repeat(151), period: 'y'.repeat(51) }
    expect(findReviewCycleErrors(longForm).name).toBeDefined()
    expect(findReviewCycleErrors(longForm).period).toBeDefined()
    expect(findReviewCycleErrors(buildValidForm())).toEqual({})
  })

  it('refuses a due date one day before the start, accepts the same day and later', () => {
    const cycleForm = buildValidForm()
    expect(findReviewCycleErrors({ ...cycleForm, due_date: '2026-05-31' }).due_date).toBeDefined()
    expect(findReviewCycleErrors({ ...cycleForm, due_date: '2026-06-01' }).due_date).toBeUndefined()
    expect(findReviewCycleErrors({ ...cycleForm, due_date: '2026-06-02' }).due_date).toBeUndefined()
  })

  it('flags row errors and duplicate position and type pairs, counting two empty types as equal', () => {
    const rowErrors = findReviewCycleErrors({ ...buildValidForm(), assignments: [{ review_template_id: '', position_id: '', employment_type: 'bogus' }] })
    expect(rowErrors['assignments.0.review_template_id']).toBeDefined()
    expect(rowErrors['assignments.0.position_id']).toBeDefined()
    expect(rowErrors['assignments.0.employment_type']).toBeDefined()
    const duplicateForm = {
      ...buildValidForm(),
      assignments: [
        { review_template_id: '4', position_id: '7', employment_type: '' },
        { review_template_id: '5', position_id: '7', employment_type: '' },
      ],
    }
    expect(findReviewCycleErrors(duplicateForm).assignments).toEqual(['Each position and employment type can be mapped once.'])
    const typedForm = { ...duplicateForm, assignments: [duplicateForm.assignments[0], { ...duplicateForm.assignments[1], employment_type: 'regular' }] }
    expect(findReviewCycleErrors(typedForm).assignments).toBeUndefined()
  })

  it('keeps one row at least, and appends only the missing positions with the bulk template', () => {
    expect(removeCycleAssignment(createReviewCycleForm(), 0).assignments).toHaveLength(1)
    expect(addCycleAssignment(createReviewCycleForm()).assignments).toHaveLength(2)
    const cycleForm = { ...buildValidForm(), bulk_template_id: '9' }
    const nextForm = appendUnmappedPositions(cycleForm, [7, 8, '8', 11])
    expect(nextForm.assignments.map((assignment) => assignment.position_id)).toEqual(['7', '8', '11'])
    expect(nextForm.assignments[1]).toEqual({ review_template_id: '9', position_id: '8', employment_type: '' })
    const blankFormResult = appendUnmappedPositions({ ...createReviewCycleForm(), bulk_template_id: '9' }, [3])
    expect(blankFormResult.assignments).toHaveLength(1)
  })

  it('offers active templates plus a saved inactive one, and active or used positions', () => {
    const templates = [
      { id: 1, name: 'A', is_active: true },
      { id: 2, name: 'B', is_active: false },
      { id: 3, name: 'C', is_active: false },
    ]
    const cycle = { assignments: [{ review_template: { id: 2 } }] }
    expect(buildTemplateOptions(templates, cycle)).toEqual([
      { value: '1', label: 'A', isInactive: false },
      { value: '2', label: 'B', isInactive: true },
    ])
    expect(buildTemplateOptions(templates, null).map((option) => option.value)).toEqual(['1'])
    const positions = [
      { id: 1, title: 'Teacher', is_active: true, is_used: true },
      { id: 2, title: 'Aide', is_active: false, is_used: true },
      { id: 3, title: 'Old', is_active: false, is_used: false },
    ]
    expect(buildPositionOptions(positions)).toEqual([
      { value: '1', label: 'Teacher' },
      { value: '2', label: 'Aide (inactive)' },
    ])
  })

  it('builds the payload with numeric ids, a null type and no bulk template', () => {
    const cycleForm = { ...buildValidForm(), bulk_template_id: '9' }
    const cyclePayload = buildReviewCyclePayload(cycleForm)
    expect(Object.keys(cyclePayload)).toEqual(['name', 'school_year_id', 'period', 'start_date', 'due_date', 'assignments'])
    expect(cyclePayload.assignments).toEqual([{ review_template_id: 4, position_id: 7, employment_type: null }])
    expect(cyclePayload.school_year_id).toBe(1)
  })
})
