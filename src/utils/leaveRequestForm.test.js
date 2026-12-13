import { describe, it, expect } from 'vitest'
import {
  CONFIRMATION_MESSAGE,
  END_BEFORE_START_MESSAGE,
  HALF_DAY_RANGE_MESSAGE,
  SPAN_MESSAGE,
  buildDayCountParams,
  buildLeaveRequestPayload,
  buildMaxDaysMessage,
  canFileLeaveFor,
  canPickHalfDay,
  clearUnfitPortion,
  createEmptyLeaveRequestForm,
  findLeaveRequestFormErrors,
  isOverRequestLimit,
} from '@/utils/leaveRequestForm.js'

const TYPE_OPTION = { isHalfDayAllowed: true, requiresConfirmation: false, maxDaysPerRequest: null }

function buildForm(overrides) {
  return {
    ...createEmptyLeaveRequestForm('3', '2031-03-03'),
    leave_type_id: '2',
    reason: 'Family',
    ...overrides,
  }
}

describe('leaveRequestForm', () => {
  it('starts with the employee preset and today as both dates', () => {
    expect(createEmptyLeaveRequestForm('3', '2031-03-03')).toEqual({
      employee_id: '3',
      leave_type_id: '',
      start_date: '2031-03-03',
      end_date: '2031-03-03',
      half_day_portion: '',
      reason: '',
      is_confirmed: false,
    })
    expect(createEmptyLeaveRequestForm(null, '2031-03-03').employee_id).toBe('')
  })

  it('requires the employee, type, dates and reason', () => {
    const emptyErrors = findLeaveRequestFormErrors(createEmptyLeaveRequestForm('', ''), TYPE_OPTION)
    expect(Object.keys(emptyErrors).sort()).toEqual(['employee_id', 'end_date', 'leave_type_id', 'reason', 'start_date'])
    expect(findLeaveRequestFormErrors(buildForm(), TYPE_OPTION)).toEqual({})
  })

  it('accepts an equal end date and refuses the day before', () => {
    expect(findLeaveRequestFormErrors(buildForm({ end_date: '2031-03-03' }), TYPE_OPTION)).toEqual({})
    expect(findLeaveRequestFormErrors(buildForm({ end_date: '2031-03-02' }), TYPE_OPTION).end_date).toEqual([END_BEFORE_START_MESSAGE])
  })

  it('caps the span at 365 days between the dates', () => {
    const spanForm = buildForm({ start_date: '2031-01-01' })
    expect(findLeaveRequestFormErrors({ ...spanForm, end_date: '2032-01-01' }, TYPE_OPTION)).toEqual({})
    expect(findLeaveRequestFormErrors({ ...spanForm, end_date: '2032-01-02' }, TYPE_OPTION).end_date).toEqual([SPAN_MESSAGE])
  })

  it('offers a half day only for one date and a type that allows it, and clears an unfit portion', () => {
    expect(canPickHalfDay(buildForm(), TYPE_OPTION)).toBe(true)
    expect(canPickHalfDay(buildForm(), { ...TYPE_OPTION, isHalfDayAllowed: false })).toBe(false)
    expect(canPickHalfDay(buildForm({ end_date: '2031-03-04' }), TYPE_OPTION)).toBe(false)
    const portionForm = buildForm({ half_day_portion: 'am' })
    expect(clearUnfitPortion(portionForm, TYPE_OPTION)).toBe(portionForm)
    expect(clearUnfitPortion({ ...portionForm, end_date: '2031-03-04' }, TYPE_OPTION).half_day_portion).toBe('')
    expect(clearUnfitPortion(portionForm, { ...TYPE_OPTION, isHalfDayAllowed: false }).half_day_portion).toBe('')
    expect(findLeaveRequestFormErrors({ ...portionForm, end_date: '2031-03-04' }, TYPE_OPTION).half_day_portion).toEqual([HALF_DAY_RANGE_MESSAGE])
  })

  it('requires the confirmation tick only for a type that needs it', () => {
    const confirmType = { ...TYPE_OPTION, requiresConfirmation: true }
    expect(findLeaveRequestFormErrors(buildForm(), confirmType).is_confirmed).toEqual([CONFIRMATION_MESSAGE])
    expect(findLeaveRequestFormErrors(buildForm({ is_confirmed: true }), confirmType)).toEqual({})
    expect(findLeaveRequestFormErrors(buildForm(), TYPE_OPTION)).toEqual({})
  })

  it('limits the reason to 500 characters', () => {
    expect(findLeaveRequestFormErrors(buildForm({ reason: 'r'.repeat(500) }), TYPE_OPTION)).toEqual({})
    expect(findLeaveRequestFormErrors(buildForm({ reason: 'r'.repeat(501) }), TYPE_OPTION).reason).toHaveLength(1)
  })

  it('builds the payload', () => {
    expect(buildLeaveRequestPayload(buildForm({ reason: ' Family ', is_confirmed: true }))).toEqual({
      employee_id: 3,
      leave_type_id: 2,
      start_date: '2031-03-03',
      end_date: '2031-03-03',
      half_day_portion: null,
      reason: 'Family',
      is_confirmed: true,
    })
    expect(buildLeaveRequestPayload(buildForm({ half_day_portion: 'pm' })).half_day_portion).toBe('pm')
  })

  it('builds day count params only once valid, with no type key', () => {
    expect(buildDayCountParams(buildForm())).toEqual({ employee_id: 3, start_date: '2031-03-03', end_date: '2031-03-03' })
    expect(buildDayCountParams(buildForm({ half_day_portion: 'am' })).half_day_portion).toBe('am')
    expect(buildDayCountParams(buildForm({ employee_id: '' }))).toBeNull()
    expect(buildDayCountParams(buildForm({ end_date: '2031-03-02' }))).toBeNull()
    expect(buildDayCountParams(buildForm({ start_date: 'bad' }))).toBeNull()
    expect(buildDayCountParams(buildForm())).not.toHaveProperty('leave_type_id')
  })

  it('lets a separated employee file until the separation date', () => {
    expect(canFileLeaveFor({ separation_date: null }, '2031-03-03')).toBe(true)
    expect(canFileLeaveFor({}, '2031-03-03')).toBe(true)
    expect(canFileLeaveFor({ separation_date: '2031-03-02' }, '2031-03-03')).toBe(false)
    expect(canFileLeaveFor({ separation_date: '2031-03-03' }, '2031-03-03')).toBe(true)
    expect(canFileLeaveFor({ separation_date: '2031-03-04' }, '2031-03-03')).toBe(true)
  })

  it('compares the count with the per-request limit and writes be message', () => {
    const limitType = { maxDaysPerRequest: '105.00' }
    expect(isOverRequestLimit({ days: '105.00' }, limitType)).toBe(false)
    expect(isOverRequestLimit({ days: '105.50' }, limitType)).toBe(true)
    expect(isOverRequestLimit({ days: '500.00' }, { maxDaysPerRequest: null })).toBe(false)
    expect(isOverRequestLimit(null, limitType)).toBe(false)
    expect(buildMaxDaysMessage('105.00')).toBe('This leave type allows at most 105.00 day(s) per request.')
  })
})
