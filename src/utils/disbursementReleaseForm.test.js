import { describe, it, expect } from 'vitest'
import {
  buildReleasePayload,
  buildReleaseRule,
  createReleaseForm,
  findReleaseFormErrors,
} from '@/utils/disbursementReleaseForm.js'

const TODAY = '2026-12-10'

describe('createReleaseForm and buildReleaseRule', () => {
  it('defaults the release date to today and reads the stored method', () => {
    expect(createReleaseForm(TODAY)).toEqual({ releaseDate: TODAY, checkNumber: '', checkDate: '', bankReference: '' })
    expect(buildReleaseRule({ payment_method: 'check' }, TODAY)).toEqual({ paymentMethod: 'check', todayIso: TODAY })
  })
})

describe('release date', () => {
  const cashRule = { paymentMethod: 'cash', todayIso: TODAY }

  it('accepts today and refuses tomorrow or a malformed date', () => {
    expect(findReleaseFormErrors(createReleaseForm(TODAY), cashRule)).toEqual({})
    expect(findReleaseFormErrors({ releaseDate: '2026-12-11' }, cashRule)).toEqual({
      release_date: ['The release date cannot be in the future.'],
    })
    expect(findReleaseFormErrors({ releaseDate: '2026-02-30' }, cashRule)).toEqual({ release_date: ['Enter a valid date.'] })
  })
})

describe('check release', () => {
  const checkRule = { paymentMethod: 'check', todayIso: TODAY }

  it('requires the check number and the check date', () => {
    expect(findReleaseFormErrors(createReleaseForm(TODAY), checkRule)).toEqual({
      check_number: ['Enter the check number.'],
      check_date: ['Enter the check date.'],
    })
  })

  it('accepts a future check date and pins the check number length at 30', () => {
    const okForm = { ...createReleaseForm(TODAY), checkNumber: 'C'.repeat(30), checkDate: '2027-01-15' }
    expect(findReleaseFormErrors(okForm, checkRule)).toEqual({})
    expect(findReleaseFormErrors({ ...okForm, checkNumber: 'C'.repeat(31) }, checkRule)).toEqual({
      check_number: ['The check number must be at most 30 characters.'],
    })
  })
})

describe('bank transfer release', () => {
  const transferRule = { paymentMethod: 'bank_transfer', todayIso: TODAY }

  it('requires a bank reference of at most 50 characters', () => {
    expect(findReleaseFormErrors(createReleaseForm(TODAY), transferRule)).toEqual({ bank_reference: ['Enter the bank reference.'] })
    const longForm = { ...createReleaseForm(TODAY), bankReference: 'B'.repeat(51) }
    expect(findReleaseFormErrors(longForm, transferRule)).toEqual({ bank_reference: ['Must be at most 50 characters.'] })
  })
})

describe('buildReleasePayload', () => {
  const filledForm = { releaseDate: TODAY, checkNumber: ' 0042 ', checkDate: '2026-12-12', bankReference: 'BT-889' }

  it('sends only the fields of the voucher method', () => {
    expect(buildReleasePayload(filledForm, 'check')).toEqual({ release_date: TODAY, check_number: '0042', check_date: '2026-12-12' })
    expect(buildReleasePayload(filledForm, 'bank_transfer')).toEqual({ release_date: TODAY, bank_reference: 'BT-889' })
    expect(buildReleasePayload(filledForm, 'cash')).toEqual({ release_date: TODAY })
  })
})
