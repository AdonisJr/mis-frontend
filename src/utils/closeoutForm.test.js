import { describe, it, expect } from 'vitest'
import {
  CHECK_TOTAL_INVALID_MESSAGE,
  REMARK_REQUIRED_MESSAGE,
  buildCloseoutCountsPayload,
  buildCloseoutSubmitPayload,
  computeCountedCents,
  computeLiveOverShortCents,
  createCloseoutForm,
  findBusinessDateError,
  findCloseoutFormErrors,
  findRemarkError,
  findReopenReasonError,
  isCloseoutFormChanged,
} from '@/utils/closeoutForm.js'

const CLOSEOUT = {
  expected_cash_check_total: '3100.00',
  over_short: '-3100.00',
  counted_check_total: '100.50',
  remark: 'Opening float',
  denominations: [
    { code: 'bill_1000', quantity: 3 },
    { code: 'coin_0_25', quantity: 4 },
  ],
}

describe('createCloseoutForm', () => {
  it('maps server rows to quantity text, a blank-for-zero check total and the remark', () => {
    const closeoutForm = createCloseoutForm(CLOSEOUT)
    expect(closeoutForm.counts.bill_1000).toBe('3')
    expect(closeoutForm.counts.coin_1).toBe('')
    expect(closeoutForm.countedCheckText).toBe('100.50')
    expect(closeoutForm.remark).toBe('Opening float')
    expect(createCloseoutForm({ counted_check_total: '0.00' })).toMatchObject({ countedCheckText: '', remark: '' })
    expect(createCloseoutForm(null).countedCheckText).toBe('')
  })
})

describe('check total', () => {
  it('accepts blank and 2 decimals and refuses the rest', () => {
    const baseForm = createCloseoutForm(null)
    expect(findCloseoutFormErrors(baseForm)).toEqual({})
    expect(findCloseoutFormErrors({ ...baseForm, countedCheckText: '12.5' })).toEqual({})
    expect(findCloseoutFormErrors({ ...baseForm, countedCheckText: '1.234' })).toEqual({
      counted_check_total: [CHECK_TOTAL_INVALID_MESSAGE],
    })
    expect(findCloseoutFormErrors({ ...baseForm, counts: { ...baseForm.counts, coin_1: '2.5' } })).toHaveProperty(
      'denominations.coin_1',
    )
  })
})

describe('computeLiveOverShortCents', () => {
  const drawerForm = createCloseoutForm({ ...CLOSEOUT, over_short: '0.00' })

  it('uses cents math while the counts have unsaved edits', () => {
    const shortForm = { ...drawerForm, counts: { ...drawerForm.counts, bill_1000: '2' } }
    expect(computeLiveOverShortCents(shortForm, CLOSEOUT)).toBe(200000 + 100 + 10050 - 310000)
    const overForm = { ...drawerForm, counts: { ...drawerForm.counts, bill_1000: '4' }, countedCheckText: '' }
    expect(computeLiveOverShortCents(overForm, CLOSEOUT)).toBe(400100 - 310000)
  })

  it('adds the counted cash and the check total', () => {
    expect(computeCountedCents({ counts: { bill_1000: '1', coin_1: '2' }, countedCheckText: '10.50' })).toBe(101250)
    expect(computeCountedCents({ counts: {}, countedCheckText: 'x' })).toBe(0)
  })

  it('uses the server figure when nothing changed, and zero when it balances', () => {
    expect(computeLiveOverShortCents(createCloseoutForm(CLOSEOUT), CLOSEOUT)).toBe(-310000)
    const balancedCloseout = { ...CLOSEOUT, expected_cash_check_total: '3010.50', over_short: '0.00' }
    expect(computeLiveOverShortCents(createCloseoutForm(balancedCloseout), balancedCloseout)).toBe(0)
  })
})

describe('findRemarkError', () => {
  it('requires a remark at any difference and limits its length', () => {
    expect(findRemarkError('', 0)).toBe('')
    expect(findRemarkError('', 1)).toBe(REMARK_REQUIRED_MESSAGE)
    expect(findRemarkError('   ', -1)).toBe(REMARK_REQUIRED_MESSAGE)
    expect(findRemarkError('One coin short', -25)).toBe('')
    expect(findRemarkError('x'.repeat(500), 0)).toBe('')
    expect(findRemarkError('x'.repeat(501), 0)).toBe('The remark must be at most 500 characters.')
  })
})

describe('payloads', () => {
  it('sends the counts as numbers and the check total as a 2-decimal string', () => {
    const closeoutForm = { counts: { bill_1000: '3', coin_0_25: '4' }, countedCheckText: '12.5', remark: '' }
    const countsPayload = buildCloseoutCountsPayload(closeoutForm, '2026-12-04')
    expect(countsPayload.business_date).toBe('2026-12-04')
    expect(countsPayload.denominations.bill_1000).toBe(3)
    expect(Object.keys(countsPayload.denominations)).toHaveLength(11)
    expect(countsPayload.counted_check_total).toBe('12.50')
    expect(buildCloseoutCountsPayload({ counts: {}, countedCheckText: '' }, '2026-12-04').counted_check_total).toBe('0.00')
  })

  it('omits a blank remark and trims a given one', () => {
    expect(buildCloseoutSubmitPayload({ remark: '  ' }, '2026-12-04')).toEqual({ business_date: '2026-12-04' })
    expect(buildCloseoutSubmitPayload({ remark: ' Short a coin ' }, '2026-12-04')).toEqual({
      business_date: '2026-12-04',
      remark: 'Short a coin',
    })
  })
})

describe('isCloseoutFormChanged', () => {
  it('compares counts and the check total but ignores the remark', () => {
    const savedForm = createCloseoutForm(CLOSEOUT)
    expect(isCloseoutFormChanged(savedForm, CLOSEOUT)).toBe(false)
    expect(isCloseoutFormChanged({ ...savedForm, remark: 'Edited remark' }, CLOSEOUT)).toBe(false)
    expect(isCloseoutFormChanged({ ...savedForm, counts: { ...savedForm.counts, coin_5: '1' } }, CLOSEOUT)).toBe(true)
    expect(isCloseoutFormChanged({ ...savedForm, countedCheckText: '100.5' }, CLOSEOUT)).toBe(false)
    expect(isCloseoutFormChanged({ ...savedForm, countedCheckText: '101' }, CLOSEOUT)).toBe(true)
    expect(isCloseoutFormChanged({ ...savedForm, counts: { ...savedForm.counts, coin_5: 'x' } }, CLOSEOUT)).toBe(true)
  })
})

describe('dates and reopen reason', () => {
  it('accepts today and refuses tomorrow, bad dates and blanks', () => {
    expect(findBusinessDateError('2026-12-04', '2026-12-04')).toBe('')
    expect(findBusinessDateError('2026-12-05', '2026-12-04')).toBe('Pick a date on or before today.')
    expect(findBusinessDateError('2026-02-30', '2026-12-04')).toBe('Enter a valid date.')
    expect(findBusinessDateError('', '2026-12-04')).toBe('Enter a valid date.')
  })

  it('needs a reopen reason of at most 500 characters', () => {
    expect(findReopenReasonError('  ')).toBe('Enter the reason for reopening.')
    expect(findReopenReasonError('Recount needed')).toBe('')
    expect(findReopenReasonError('x'.repeat(501))).toBe('The reason must be at most 500 characters.')
  })
})
