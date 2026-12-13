import { describe, it, expect } from 'vitest'
import {
  buildFormFromHoliday,
  buildHolidayPayload,
  createEmptyHolidayForm,
  findHolidayFormErrors,
} from '@/utils/holidayForm.js'

function buildForm(overrides) {
  return { date: '2030-09-13', name: 'Fiesta', type: 'regular', ...overrides }
}

describe('holidayForm', () => {
  it('starts on today as a regular holiday', () => {
    expect(createEmptyHolidayForm('2030-09-13')).toEqual({ date: '2030-09-13', name: '', type: 'regular' })
  })

  it('loads a holiday', () => {
    expect(buildFormFromHoliday({ id: 1, date: '2030-09-13', name: 'Fiesta', type: 'regular' })).toEqual(buildForm())
  })

  it('accepts the date edges and refuses the days beyond them', () => {
    expect(findHolidayFormErrors(buildForm({ date: '2000-01-01' })).date).toBeUndefined()
    expect(findHolidayFormErrors(buildForm({ date: '2100-12-31' })).date).toBeUndefined()
    expect(findHolidayFormErrors(buildForm({ date: '1999-12-31' })).date).toBeDefined()
    expect(findHolidayFormErrors(buildForm({ date: '2101-01-01' })).date).toBeDefined()
    expect(findHolidayFormErrors(buildForm({ date: '2030-02-30' })).date).toBeDefined()
  })

  it('limits the name to 100 characters and the type to the known ones', () => {
    expect(findHolidayFormErrors(buildForm({ name: ' ' })).name).toBeDefined()
    expect(findHolidayFormErrors(buildForm({ name: 'a'.repeat(100) })).name).toBeUndefined()
    expect(findHolidayFormErrors(buildForm({ name: 'a'.repeat(101) })).name).toBeDefined()
    expect(findHolidayFormErrors(buildForm({ type: 'other' })).type).toBeDefined()
    expect(findHolidayFormErrors(buildForm())).toEqual({})
  })

  it('builds the exact trimmed payload', () => {
    expect(buildHolidayPayload(buildForm({ name: ' Fiesta ' }))).toEqual({ date: '2030-09-13', name: 'Fiesta', type: 'regular' })
  })
})
