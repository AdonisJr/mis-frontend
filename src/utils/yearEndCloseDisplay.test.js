import { describe, it, expect } from 'vitest'
import {
  buildClosingPreview,
  buildPostYearEndConfirmMessage,
  buildPrepareConfirmMessage,
  buildYearEndActions,
  buildYearEndStateText,
  buildYearEndSummary,
  getYearEndStatusChip,
} from '@/utils/yearEndCloseDisplay.js'

const PERSON = { id: 4, name: 'Ana Cruz' }
const RE_ACCOUNT = { id: 9, code: '3020', name: 'Retained earnings' }
const POSTED_CLOSE = {
  id: 1,
  year: 2030,
  status: 'posted',
  prepared_by: PERSON,
  prepared_at: '2031-01-02T01:00:00Z',
  posted_by: { id: 5, name: 'Ben Lim' },
  posted_at: '2031-01-03T01:00:00Z',
  journal_entry: { id: 77, number: 'JE-2030-0099' },
  reversal_entry: null,
  undone_by: null,
  undone_at: null,
  undo_reason: null,
  can_post: false,
  can_undo: true,
}
const UNDONE_CLOSE = {
  ...POSTED_CLOSE,
  status: 'undone',
  reversal_entry: { id: 88, number: 'JE-2030-0100' },
  undone_by: { id: 5, name: 'Ben Lim' },
  undone_at: '2031-01-04T01:00:00Z',
  undo_reason: 'Wrong figures',
  can_undo: false,
}
const PREVIEW = {
  net_income: '7800.00',
  retained_earnings_account: RE_ACCOUNT,
  lines: [
    { account: { id: 1, code: '4010', name: 'Tuition' }, debit: '9000.00', credit: '0.00' },
    { account: { id: 2, code: '5030', name: 'Utilities' }, debit: '0.00', credit: '1200.00' },
    { account: RE_ACCOUNT, debit: '0.00', credit: '7800.00' },
  ],
}

describe('yearEndCloseDisplay', () => {
  it('maps the statuses to chips with words and null for an unknown one', () => {
    expect(getYearEndStatusChip('prepared').label).toBe('Prepared')
    expect(getYearEndStatusChip('posted').label).toBe('Posted')
    expect(getYearEndStatusChip('undone').label).toBe('Undone')
    expect(getYearEndStatusChip('void')).toBeNull()
  })

  it('summarises a posted close with the closing entry link', () => {
    const summaryItems = buildYearEndSummary(POSTED_CLOSE)

    expect(summaryItems.map((summaryItem) => summaryItem.label)).toEqual(['Prepared by', 'Posted by', 'Closing entry'])
    expect(summaryItems[0].text).toMatch(/^Ana Cruz · /)
    expect(summaryItems[2].entryLink).toEqual({ entryId: 77, number: 'JE-2030-0099' })
  })

  it('summarises an undone close with the reversal link and the reason', () => {
    const summaryItems = buildYearEndSummary(UNDONE_CLOSE)
    const itemLabels = summaryItems.map((summaryItem) => summaryItem.label)

    expect(itemLabels).toEqual(['Prepared by', 'Posted by', 'Closing entry', 'Reversal entry', 'Undone by', 'Undo reason'])
    expect(summaryItems[3].entryLink.entryId).toBe(88)
    expect(summaryItems[5].text).toBe('Wrong figures')
  })

  it('returns no summary without a year-end close', () => {
    expect(buildYearEndSummary(null)).toEqual([])
  })

  it('builds the preview rows and blanks a zero cell', () => {
    const closingPreview = buildClosingPreview(PREVIEW)

    expect(closingPreview.rows[0]).toMatchObject({ key: 'line-0', accountText: '4010 Tuition', credit: '' })
    expect(closingPreview.rows[0].debit).not.toBe('')
    expect(closingPreview.retainedEarningsText).toBe('3020 Retained earnings')
  })

  it('shows net income and puts a net loss in parentheses', () => {
    expect(buildClosingPreview(PREVIEW).netIncome.isNegative).toBe(false)

    const lossPreview = buildClosingPreview({ ...PREVIEW, net_income: '-1200.00' })

    expect(lossPreview.netIncome.isNegative).toBe(true)
    expect(lossPreview.netIncome.text).toMatch(/^\(.*1,200\.00\)$/)
  })

  it('flags a missing retained-earnings mapping and returns null without a preview', () => {
    expect(buildClosingPreview({ ...PREVIEW, retained_earnings_account: null }).isMappingMissing).toBe(true)
    expect(buildClosingPreview(null)).toBeNull()
  })

  it('gives an admin viewer the post and undo actions the server allows', () => {
    const accountingYear = { can_prepare_year_end: false, year_end_close: { can_post: true, can_undo: true } }

    expect(buildYearEndActions(accountingYear, true)).toEqual({ canPrepare: false, canPost: true, canUndo: true })
  })

  it('hides post and undo from an accountant and returns all false for a non-object', () => {
    const accountingYear = { can_prepare_year_end: true, year_end_close: { can_post: true, can_undo: true } }

    expect(buildYearEndActions(accountingYear, false)).toEqual({ canPrepare: true, canPost: false, canUndo: false })
    expect(buildYearEndActions(null, true)).toEqual({ canPrepare: false, canPost: false, canUndo: false })
  })

  it('words the state text for open months, closed months and an existing close', () => {
    expect(buildYearEndStateText({ year: 2030, all_months_closed: false, year_end_close: null })).toBe(
      'Close all 12 months of 2030 to prepare the year-end close.',
    )
    expect(buildYearEndStateText({ year: 2030, all_months_closed: true, year_end_close: null })).toBe(
      'All 12 months of 2030 are closed. The year-end close can be prepared.',
    )
    expect(buildYearEndStateText({ year: 2030, all_months_closed: true, year_end_close: POSTED_CLOSE })).toBe('')
  })

  it('words the prepare and post confirmations', () => {
    const accountingYear = { year: 2030, closing_preview: PREVIEW }

    expect(buildPrepareConfirmMessage(accountingYear)).toBe('Prepare the 2030 year-end close? Another admin must post it.')
    expect(buildPostYearEndConfirmMessage(accountingYear)).toMatch(
      /^Post the 2030 year-end close\? Net income of .*7,800\.00 moves to 3020 Retained earnings in one entry dated Dec 31, 2030\.$/,
    )
  })
})
