import { describe, it, expect } from 'vitest'
import {
  buildFormFromWorkSchedule,
  buildWorkScheduleAssignmentPayload,
  buildWorkSchedulePayload,
  createEmptyWorkScheduleForm,
  createWorkScheduleAssignmentForm,
  findWorkScheduleAssignmentErrors,
  findWorkScheduleFormErrors,
  mapServerScheduleErrors,
} from '@/utils/workScheduleForm.js'

function buildForm(overrides) {
  return { ...createEmptyWorkScheduleForm(), name: 'Half day', ...overrides }
}

function setDay(scheduleForm, weekday, dayChanges) {
  return {
    ...scheduleForm,
    days: scheduleForm.days.map((dayRow) => (dayRow.weekday === String(weekday) ? { ...dayRow, ...dayChanges } : dayRow)),
  }
}

describe('empty and loaded forms', () => {
  it('starts with Mon-Fri checked and 07:30-16:30', () => {
    const emptyForm = createEmptyWorkScheduleForm()
    expect(emptyForm).toMatchObject({ name: '', break_minutes: '60', grace_minutes: '15' })
    expect(emptyForm.days.map((dayRow) => dayRow.weekday)).toEqual(['1', '2', '3', '4', '5', '6', '7'])
    expect(emptyForm.days.map((dayRow) => dayRow.isWorkday)).toEqual([true, true, true, true, true, false, false])
    expect(emptyForm.days[0]).toMatchObject({ start_time: '07:30', end_time: '16:30' })
  })

  it('loads a schedule with rest days 6 and 7 unchecked', () => {
    const regular = {
      name: 'Regular',
      break_minutes: 60,
      grace_minutes: 15,
      days: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, start_time: '07:30', end_time: '16:30' })),
    }
    const loadedForm = buildFormFromWorkSchedule(regular)
    expect(loadedForm).toMatchObject({ name: 'Regular', break_minutes: '60', grace_minutes: '15' })
    expect(loadedForm.days.map((dayRow) => dayRow.isWorkday)).toEqual([true, true, true, true, true, false, false])
  })
})

describe('findWorkScheduleFormErrors', () => {
  it('requires a name of at most 100 characters', () => {
    expect(findWorkScheduleFormErrors(buildForm({ name: ' ' })).name).toBeDefined()
    expect(findWorkScheduleFormErrors(buildForm({ name: 'a'.repeat(100) })).name).toBeUndefined()
    expect(findWorkScheduleFormErrors(buildForm({ name: 'a'.repeat(101) })).name).toBeDefined()
  })

  it('accepts break 0 and 240 and refuses the rest', () => {
    for (const goodBreak of ['0', '240']) {
      expect(findWorkScheduleFormErrors(buildForm({ break_minutes: goodBreak })).break_minutes).toBeUndefined()
    }
    for (const badBreak of ['241', '-1', '1.5', 'abc', '']) {
      expect(findWorkScheduleFormErrors(buildForm({ break_minutes: badBreak })).break_minutes).toBeDefined()
    }
  })

  it('accepts grace 120 and refuses 121', () => {
    expect(findWorkScheduleFormErrors(buildForm({ grace_minutes: '120' })).grace_minutes).toBeUndefined()
    expect(findWorkScheduleFormErrors(buildForm({ grace_minutes: '121' })).grace_minutes).toBeDefined()
  })

  it('needs at least one workday', () => {
    const restOnly = { ...buildForm(), days: buildForm().days.map((dayRow) => ({ ...dayRow, isWorkday: false })) }
    expect(findWorkScheduleFormErrors(restOnly).days).toEqual(['Choose at least one workday.'])
  })

  it('refuses a time that is not HH:MM', () => {
    expect(findWorkScheduleFormErrors(setDay(buildForm(), 1, { start_time: '7:30' })).day_1_start_time).toBeDefined()
  })

  it('refuses an end equal to or before the start and accepts one minute later', () => {
    expect(findWorkScheduleFormErrors(setDay(buildForm(), 1, { end_time: '07:30' })).day_1_end_time).toBeDefined()
    expect(findWorkScheduleFormErrors(setDay(buildForm(), 1, { end_time: '07:00' })).day_1_end_time).toBeDefined()
    expect(findWorkScheduleFormErrors(setDay(buildForm(), 1, { end_time: '07:31' })).day_1_end_time).toBeUndefined()
  })

  it('does not check the times of a rest day', () => {
    const restDayForm = setDay(buildForm(), 6, { isWorkday: false, start_time: 'x', end_time: '' })
    expect(findWorkScheduleFormErrors(restDayForm)).toEqual({})
  })
})

describe('buildWorkSchedulePayload', () => {
  it('sends the checked rows only, weekday ascending, with integers', () => {
    const scheduleForm = setDay(buildForm({ name: ' Half day ', break_minutes: '0', grace_minutes: '10' }), 6, {
      isWorkday: true,
      start_time: '08:00',
      end_time: '12:00',
    })
    const payload = buildWorkSchedulePayload({ ...scheduleForm, days: [...scheduleForm.days].reverse() })
    expect(payload.name).toBe('Half day')
    expect(payload.break_minutes).toBe(0)
    expect(payload.grace_minutes).toBe(10)
    expect(payload.days.map((day) => day.weekday)).toEqual([1, 2, 3, 4, 5, 6])
    expect(payload.days[5]).toEqual({ weekday: 6, start_time: '08:00', end_time: '12:00' })
  })
})

describe('mapServerScheduleErrors', () => {
  it('maps a payload index back to the weekday row', () => {
    const tuesdayFirst = setDay(buildForm(), 1, { isWorkday: false })
    const mappedErrors = mapServerScheduleErrors(
      { 'days.0.end_time': ['bad'], 'days.1.start_time': ['worse'], name: ['taken'], days: ['none'] },
      tuesdayFirst,
    )
    expect(mappedErrors).toEqual({ day_2_end_time: ['bad'], day_3_start_time: ['worse'], name: ['taken'], days: ['none'] })
  })

  it('maps a weekday error to the days key', () => {
    expect(mapServerScheduleErrors({ 'days.0.weekday': ['dup'] }, buildForm())).toEqual({ days: ['dup'] })
  })
})

describe('assignment form', () => {
  it('starts on today with no schedule', () => {
    expect(createWorkScheduleAssignmentForm('2030-09-01')).toEqual({ work_schedule_id: '', effective_from: '2030-09-01' })
  })

  it('needs a schedule and a real date strictly after the latest', () => {
    const missing = findWorkScheduleAssignmentErrors({ work_schedule_id: '', effective_from: '2030-09-02' }, '2030-09-01')
    expect(missing.work_schedule_id).toBeDefined()
    const sameDay = findWorkScheduleAssignmentErrors({ work_schedule_id: '3', effective_from: '2030-09-01' }, '2030-09-01')
    expect(sameDay.effective_from).toBeDefined()
    const nextDay = findWorkScheduleAssignmentErrors({ work_schedule_id: '3', effective_from: '2030-09-02' }, '2030-09-01')
    expect(nextDay).toEqual({})
    expect(findWorkScheduleAssignmentErrors({ work_schedule_id: '3', effective_from: '2030-09-01' }, null)).toEqual({})
    expect(findWorkScheduleAssignmentErrors({ work_schedule_id: '3', effective_from: 'x' }, null).effective_from).toBeDefined()
  })

  it('builds the payload with an integer id', () => {
    expect(buildWorkScheduleAssignmentPayload({ work_schedule_id: '3', effective_from: '2030-09-02' })).toEqual({
      work_schedule_id: 3,
      effective_from: '2030-09-02',
    })
  })
})
