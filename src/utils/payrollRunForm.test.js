import { describe, it, expect } from 'vitest'
import {
  applySelectedPeriod,
  buildCancelPayload,
  buildExclusionPayload,
  buildRunPayload,
  createReasonForm,
  createRunForm,
  filterEmployeeOptions,
  findExclusionErrors,
  findRunFormErrors,
  readEmployeeIdsError,
  toggleEmployeeId,
} from '@/utils/payrollRunForm.js'

const OPEN_PERIOD = { id: 12, status: 'open' }

describe('createRunForm and applySelectedPeriod', () => {
  it('starts regular and empty, stores the period as strings and clears it', () => {
    expect(createRunForm()).toEqual({ type: 'regular', pay_period_id: '', pay_period_status: '', pay_date: '', employee_ids: [] })
    const picked = applySelectedPeriod(createRunForm(), OPEN_PERIOD)
    expect(picked).toMatchObject({ pay_period_id: '12', pay_period_status: 'open' })
    expect(applySelectedPeriod(picked, null)).toMatchObject({ pay_period_id: '', pay_period_status: '' })
  })
})

describe('findRunFormErrors', () => {
  it('checks a regular run: none, locked and open (C8)', () => {
    expect(findRunFormErrors(createRunForm()).pay_period_id).toEqual(['Choose a pay period.'])
    const locked = applySelectedPeriod(createRunForm(), { id: 12, status: 'in_payroll' })
    expect(findRunFormErrors(locked).pay_period_id).toEqual(['This pay period is already in payroll.'])
    expect(findRunFormErrors(applySelectedPeriod(createRunForm(), OPEN_PERIOD))).toEqual({})
  })

  it('checks an off-cycle run and ignores the period', () => {
    const offCycle = { ...createRunForm(), type: 'off_cycle', pay_period_id: '', pay_date: '2031-02-30' }
    expect(findRunFormErrors(offCycle)).toEqual({
      pay_date: ['Enter a valid pay date.'],
      employee_ids: ['Choose at least one employee.'],
    })
    expect(findRunFormErrors({ ...offCycle, pay_date: '2031-03-20', employee_ids: ['3'] })).toEqual({})
  })
})

describe('buildRunPayload', () => {
  it('builds both payloads from string input', () => {
    expect(buildRunPayload(applySelectedPeriod(createRunForm(), OPEN_PERIOD))).toEqual({ type: 'regular', pay_period_id: 12 })
    expect(buildRunPayload({ ...createRunForm(), type: 'off_cycle', pay_date: '2031-03-20', employee_ids: ['3', '8'] })).toEqual({
      type: 'off_cycle',
      pay_date: '2031-03-20',
      employee_ids: [3, 8],
    })
  })
})

describe('employee picker helpers', () => {
  it('keeps a hidden employee ticked and filters by label (C9)', () => {
    const options = [
      { value: '3', label: 'E-3 — Cruz, Ana' },
      { value: '8', label: 'E-8 — Reyes, Bo' },
    ]
    const ticked = toggleEmployeeId(toggleEmployeeId([], '3'), '8')
    expect(ticked).toEqual(['3', '8'])
    expect(filterEmployeeOptions(options, '  reyes ').map((option) => option.value)).toEqual(['8'])
    expect(toggleEmployeeId(ticked, '3')).toEqual(['8'])
    expect(buildRunPayload({ ...createRunForm(), type: 'off_cycle', pay_date: '2031-03-20', employee_ids: ticked }).employee_ids).toEqual([3, 8])
    expect(filterEmployeeOptions(options, '')).toBe(options)
  })

  it('reads the first employee_ids error, also under an indexed key', () => {
    expect(readEmployeeIdsError({ 'employee_ids.1': ['Does not exist.'] })).toBe('Does not exist.')
    expect(readEmployeeIdsError({ employee_ids: ['Required.'], pay_date: ['x'] })).toBe('Required.')
    expect(readEmployeeIdsError({ pay_date: ['x'] })).toBe('')
    expect(readEmployeeIdsError(null)).toBe('')
  })
})

describe('reason forms', () => {
  it('checks the exclusion employee and reason edges and builds both payloads', () => {
    expect(findExclusionErrors({ employee_id: '', reason: '' })).toEqual({
      employee_id: ['Choose an employee.'],
      reason: ['Reason is required.'],
    })
    expect(findExclusionErrors({ employee_id: '3', reason: 'a'.repeat(500) })).toEqual({})
    expect(findExclusionErrors({ employee_id: '3', reason: 'a'.repeat(501) }).reason).toBeDefined()
    expect(buildExclusionPayload({ employee_id: '3', reason: ' On leave ' })).toEqual({ employee_id: 3, reason: 'On leave' })
    expect(buildCancelPayload({ reason: ' Wrong period ' })).toEqual({ reason: 'Wrong period' })
    expect(createReasonForm(3)).toEqual({ employee_id: '3', reason: '' })
  })
})
