import { describe, it, expect } from 'vitest'
import {
  CLOSE_STAGE_BLOCKED,
  CLOSE_STAGE_WARNED,
  REASON_LENGTH_MESSAGE,
  REASON_REQUIRED_MESSAGE,
  buildClosePayload,
  buildReasonPayload,
  buildReopenAction,
  buildUndoAction,
  buildYearEndPayload,
  findReasonError,
  pickCloseStage,
  readCloseRefusal,
} from '@/utils/accountingPeriodForm.js'

const PERIOD_ROW = { year: 2030, month: 3, label: 'March 2030' }
const BLOCKER = { code: 'draft_entries', count: 2, message: 'Draft journal entries dated in this month: 2.' }
const WARNING = { code: 'undeposited_closeouts', count: 1, message: 'Verified cashier closeouts in this month that are not fully deposited: 1.' }

function buildRefusalError(blockers, warnings) {
  return {
    response: {
      status: 422,
      data: { message: 'The month cannot be closed. Resolve every blocker first.', blockers, warnings },
    },
  }
}

describe('accountingPeriodForm', () => {
  it('builds the close payload with the acknowledgement only when set', () => {
    expect(buildClosePayload(PERIOD_ROW, false)).toEqual({ year: 2030, month: 3 })
    expect(buildClosePayload(PERIOD_ROW, true)).toEqual({ year: 2030, month: 3, acknowledge_warnings: true })
  })

  it('reads a refusal into keyed items and the server message', () => {
    const closeRefusal = readCloseRefusal(buildRefusalError([BLOCKER], [WARNING]))

    expect(closeRefusal.message).toBe('The month cannot be closed. Resolve every blocker first.')
    expect(closeRefusal.blockers).toEqual([{ key: 'draft_entries-0', code: 'draft_entries', text: BLOCKER.message }])
    expect(closeRefusal.warnings[0].key).toBe('undeposited_closeouts-0')
  })

  it('returns no refusal for a 422 with field errors, a 403 or no response', () => {
    expect(readCloseRefusal({ response: { status: 422, data: { message: 'x', errors: { month: ['bad'] } } } })).toBeNull()
    expect(readCloseRefusal({ response: { status: 403, data: { message: 'Unauthorized' } } })).toBeNull()
    expect(readCloseRefusal(new Error('offline'))).toBeNull()
  })

  it('picks the blocked stage with blockers and the warned stage without', () => {
    expect(pickCloseStage(readCloseRefusal(buildRefusalError([BLOCKER], [WARNING])))).toBe(CLOSE_STAGE_BLOCKED)
    expect(pickCloseStage(readCloseRefusal(buildRefusalError([], [WARNING])))).toBe(CLOSE_STAGE_WARNED)
  })

  it('requires a reason, whitespace included', () => {
    expect(findReasonError('')).toBe(REASON_REQUIRED_MESSAGE)
    expect(findReasonError('   ')).toBe(REASON_REQUIRED_MESSAGE)
  })

  it('accepts 500 characters and refuses 501', () => {
    expect(findReasonError('a'.repeat(500))).toBe('')
    expect(findReasonError('a'.repeat(501))).toBe(REASON_LENGTH_MESSAGE)
  })

  it('builds the reopen action and its trimmed payload', () => {
    const reopenAction = buildReopenAction(PERIOD_ROW)

    expect(reopenAction.prompt).toBe('Reopen March 2030? Entries dated in it can be posted again.')
    expect(reopenAction.successMessage).toBe('March 2030 reopened.')
    expect(buildReasonPayload(reopenAction, '  Late invoice ')).toEqual({ year: 2030, month: 3, reason: 'Late invoice' })
  })

  it('builds the undo action and a payload without a month', () => {
    const undoAction = buildUndoAction(2030)

    expect(undoAction.prompt).toBe('Undo the 2030 year-end close? A reversal dated Dec 31, 2030 will be posted.')
    expect(buildReasonPayload(undoAction, 'Wrong figures')).toEqual({ year: 2030, reason: 'Wrong figures' })
  })

  it('builds the year-end payload', () => {
    expect(buildYearEndPayload(2030)).toEqual({ year: 2030 })
  })
})
