import { describe, it, expect } from 'vitest'
import {
  buildAssignmentPayload,
  buildFormFromPaySchedule,
  buildGeneratePayload,
  buildPaySchedulePayload,
  buildPayScheduleListParams,
  createAssignmentForm,
  createEmptyPayScheduleForm,
  createGenerateForm,
  findAssignmentErrors,
  findGenerateErrors,
  findPayScheduleFormErrors,
} from '@/utils/payScheduleForm.js'

function buildForm(overrides) {
  return { ...createEmptyPayScheduleForm(), name: 'Plant staff', ...overrides }
}

describe('schedule form', () => {
  it('starts semi-monthly on the 15th paid on Friday', () => {
    expect(createEmptyPayScheduleForm()).toEqual({ name: '', frequency: 'semi_monthly', first_cutoff_end_day: '15', pay_weekday: '5' })
  })

  it('builds from a record, turning numbers into strings and nulls into defaults', () => {
    expect(buildFormFromPaySchedule({ name: 'A', frequency: 'weekly', first_cutoff_end_day: null, pay_weekday: 3 })).toEqual({
      name: 'A',
      frequency: 'weekly',
      first_cutoff_end_day: '15',
      pay_weekday: '3',
    })
    expect(buildFormFromPaySchedule(null)).toEqual(createEmptyPayScheduleForm())
  })

  it('checks the name length', () => {
    expect(findPayScheduleFormErrors(buildForm({ name: ' ' })).name).toBeDefined()
    expect(findPayScheduleFormErrors(buildForm({ name: 'a'.repeat(100) })).name).toBeUndefined()
    expect(findPayScheduleFormErrors(buildForm({ name: 'a'.repeat(101) })).name).toBeDefined()
  })

  it('refuses an unknown frequency', () => {
    expect(findPayScheduleFormErrors(buildForm({ frequency: 'daily' })).frequency).toBeDefined()
  })

  it('accepts cut-off days 1 and 27 and refuses 0, 28 and non-integers', () => {
    for (const day of ['1', '27', '15']) {
      expect(findPayScheduleFormErrors(buildForm({ first_cutoff_end_day: day })).first_cutoff_end_day).toBeUndefined()
    }
    for (const day of ['0', '28', '15.5', 'abc', '']) {
      expect(findPayScheduleFormErrors(buildForm({ first_cutoff_end_day: day })).first_cutoff_end_day).toBeDefined()
    }
  })

  it('ignores the cut-off day for monthly and the weekday for non-weekly', () => {
    expect(findPayScheduleFormErrors(buildForm({ frequency: 'monthly', first_cutoff_end_day: 'abc', pay_weekday: '9' }))).toEqual({})
  })

  it('checks the weekday for weekly schedules', () => {
    for (const weekday of ['1', '7']) {
      expect(findPayScheduleFormErrors(buildForm({ frequency: 'weekly', pay_weekday: weekday })).pay_weekday).toBeUndefined()
    }
    for (const weekday of ['0', '8']) {
      expect(findPayScheduleFormErrors(buildForm({ frequency: 'weekly', pay_weekday: weekday })).pay_weekday).toBeDefined()
    }
  })

  it('sends only the rule field that applies, as integers', () => {
    expect(buildPaySchedulePayload(buildForm({ name: ' Plant staff ' }))).toEqual({
      name: 'Plant staff',
      frequency: 'semi_monthly',
      first_cutoff_end_day: 15,
      pay_weekday: null,
    })
    expect(buildPaySchedulePayload(buildForm({ frequency: 'weekly' }))).toEqual({
      name: 'Plant staff',
      frequency: 'weekly',
      first_cutoff_end_day: null,
      pay_weekday: 5,
    })
    expect(buildPaySchedulePayload(buildForm({ frequency: 'monthly' }))).toEqual({
      name: 'Plant staff',
      frequency: 'monthly',
      first_cutoff_end_day: null,
      pay_weekday: null,
    })
  })
})

describe('generate form', () => {
  it('turns the year string into an integer', () => {
    expect(createGenerateForm(2027)).toEqual({ year: '2027' })
    expect(buildGeneratePayload({ year: '2027' })).toEqual({ year: 2027 })
  })

  it('accepts 2000 and 2100 and refuses the outside years', () => {
    for (const year of ['2000', '2027', '2100']) expect(findGenerateErrors({ year })).toEqual({})
    for (const year of ['1999', '2101', '20x7', '']) expect(findGenerateErrors({ year }).year).toBeDefined()
  })
})

describe('assignment form', () => {
  it('starts on today with no schedule', () => {
    expect(createAssignmentForm('2027-03-01')).toEqual({ pay_schedule_id: '', effective_from: '2027-03-01' })
  })

  it('needs a schedule and a real date', () => {
    expect(findAssignmentErrors({ pay_schedule_id: '', effective_from: '2027-03-01' }, null).pay_schedule_id).toBeDefined()
    expect(findAssignmentErrors({ pay_schedule_id: '2', effective_from: '2027-02-30' }, null).effective_from).toBeDefined()
    expect(findAssignmentErrors({ pay_schedule_id: '2', effective_from: '2027-03-01' }, null)).toEqual({})
  })

  it('refuses the same day as the latest assignment and accepts the next day', () => {
    const sameDay = findAssignmentErrors({ pay_schedule_id: '2', effective_from: '2027-03-01' }, '2027-03-01')
    const nextDay = findAssignmentErrors({ pay_schedule_id: '2', effective_from: '2027-03-02' }, '2027-03-01')
    expect(sameDay.effective_from).toBeDefined()
    expect(nextDay).toEqual({})
  })

  it('builds the payload with an integer id', () => {
    expect(buildAssignmentPayload({ pay_schedule_id: '3', effective_from: '2027-03-02' })).toEqual({
      pay_schedule_id: 3,
      effective_from: '2027-03-02',
    })
  })
})

describe('buildPayScheduleListParams', () => {
  it('sends only a normalized search and a known status, never a page', () => {
    expect(buildPayScheduleListParams({ search: '  semi   monthly ', status: 'active' })).toEqual({ search: 'semi monthly', status: 'active' })
    expect(buildPayScheduleListParams({ search: '', status: 'bogus', page: 3 })).toEqual({})
    expect(buildPayScheduleListParams(undefined)).toEqual({})
  })
})
