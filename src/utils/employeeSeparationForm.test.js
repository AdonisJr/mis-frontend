import { describe, it, expect } from 'vitest'
import {
  HIRE_DATE_REQUIRED_MESSAGE,
  buildSeparationPayload,
  createSeparationForm,
  findSeparationErrors,
} from '@/utils/employeeSeparationForm.js'

const HIRE_DATE = '2020-06-01'

describe('createSeparationForm', () => {
  it('defaults the date to today with a blank reason', () => {
    expect(createSeparationForm('2026-12-11')).toEqual({ separation_date: '2026-12-11', separation_reason: '' })
  })
})

describe('findSeparationErrors', () => {
  it('requires a reason and refuses 501 characters but accepts 500', () => {
    const blankReason = { separation_date: '2026-12-11', separation_reason: ' ' }
    expect(findSeparationErrors(blankReason, HIRE_DATE)).toHaveProperty('separation_reason')
    expect(findSeparationErrors({ ...blankReason, separation_reason: 'x'.repeat(501) }, HIRE_DATE)).toHaveProperty(
      'separation_reason',
    )
    expect(findSeparationErrors({ ...blankReason, separation_reason: 'x'.repeat(500) }, HIRE_DATE)).toEqual({})
  })

  it('accepts a separation on the hire date and refuses the day before', () => {
    const sameDay = { separation_date: HIRE_DATE, separation_reason: 'Resigned' }
    const dayBefore = { separation_date: '2020-05-31', separation_reason: 'Resigned' }
    expect(findSeparationErrors(sameDay, HIRE_DATE)).toEqual({})
    expect(findSeparationErrors(dayBefore, HIRE_DATE)).toHaveProperty('separation_date')
  })

  it('asks for the hire date first when the employee has none', () => {
    const separationForm = { separation_date: '2026-12-11', separation_reason: 'Resigned' }
    expect(findSeparationErrors(separationForm, null)).toEqual({ separation_date: [HIRE_DATE_REQUIRED_MESSAGE] })
    expect(findSeparationErrors(separationForm, '')).toEqual({ separation_date: ['Set the hire date first.'] })
  })

  it('requires the date', () => {
    expect(findSeparationErrors({ separation_date: '', separation_reason: 'x' }, HIRE_DATE)).toHaveProperty(
      'separation_date',
    )
  })
})

describe('buildSeparationPayload', () => {
  it('trims both fields', () => {
    expect(buildSeparationPayload({ separation_date: '2026-12-11', separation_reason: ' Resigned ' })).toEqual({
      separation_date: '2026-12-11',
      separation_reason: 'Resigned',
    })
  })
})
