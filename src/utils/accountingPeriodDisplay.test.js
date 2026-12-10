import { describe, it, expect } from 'vitest'
import {
  ACCOUNTING_YEAR_MAX,
  ACCOUNTING_YEAR_MIN,
  YEAR_INVALID_MESSAGE,
  buildAccountingYearParams,
  buildPeriodRows,
  buildYearQuery,
  findYearError,
  formatPeriodLabelFromDate,
  getPeriodStatusChip,
  isClosedPeriodMessage,
  parseYearText,
  readYearQuery,
} from '@/utils/accountingPeriodDisplay.js'

const CLOSED_PERIOD = {
  year: 2030,
  month: 3,
  label: 'March 2030',
  status: 'closed',
  closed_by: { id: 4, name: 'Ana Cruz' },
  closed_at: '2030-04-02T01:30:00Z',
  reopened_by: { id: 5, name: 'Ben Lim' },
  reopened_at: '2030-04-01T01:30:00Z',
  reopen_reason: 'Late invoice',
  entry_count: 12,
  can_close: false,
  can_reopen: true,
}
const OPEN_PERIOD = {
  year: 2030,
  month: 4,
  label: 'April 2030',
  status: 'open',
  closed_by: null,
  closed_at: null,
  reopened_by: null,
  reopened_at: null,
  reopen_reason: null,
  entry_count: 0,
  can_close: true,
  can_reopen: false,
}

describe('accountingPeriodDisplay', () => {
  it('labels a date with its month name at the January and December edges', () => {
    expect(formatPeriodLabelFromDate('2030-01-15')).toBe('January 2030')
    expect(formatPeriodLabelFromDate('2030-12-31')).toBe('December 2030')
  })

  it('returns an empty label for an unparsable date', () => {
    expect(formatPeriodLabelFromDate('2030-13-01')).toBe('')
    expect(formatPeriodLabelFromDate('')).toBe('')
    expect(formatPeriodLabelFromDate(null)).toBe('')
  })

  it('recognises the exact closed-period message', () => {
    expect(isClosedPeriodMessage('The accounting period March 2030 is closed.')).toBe(true)
  })

  it('rejects other period messages and non-text values', () => {
    expect(isClosedPeriodMessage('The accounting period March 2030 is already closed.')).toBe(false)
    expect(isClosedPeriodMessage('The accounting period March 2030 is not closed.')).toBe(false)
    expect(isClosedPeriodMessage(42)).toBe(false)
  })

  it('maps the period statuses to chips with words and null for an unknown one', () => {
    expect(getPeriodStatusChip('open').label).toBe('Open')
    expect(getPeriodStatusChip('closed').label).toBe('Closed')
    expect(getPeriodStatusChip('locked')).toBeNull()
  })

  it('builds a closed row with closer, date, entry count and reopen note', () => {
    const [closedRow] = buildPeriodRows({ periods: [CLOSED_PERIOD] })

    expect(closedRow.key).toBe('period-2030-3')
    expect(closedRow.closedByText).toBe('Ana Cruz')
    expect(closedRow.closedAtText).not.toBe('—')
    expect(closedRow.entryCountText).toBe('12')
    expect(closedRow.reopenNote).toMatch(/^Reopened by Ben Lim on .+: Late invoice$/)
  })

  it('builds an open row with placeholders and the close flag', () => {
    const [openRow] = buildPeriodRows({ periods: [OPEN_PERIOD] })

    expect(openRow.closedByText).toBe('—')
    expect(openRow.closedAtText).toBe('—')
    expect(openRow.entryCountText).toBe('0')
    expect(openRow.reopenNote).toBe('')
    expect(openRow.canClose).toBe(true)
  })

  it('follows the server reopen flag only', () => {
    const periodRows = buildPeriodRows({ periods: [CLOSED_PERIOD, { ...CLOSED_PERIOD, month: 2, can_reopen: false }] })

    expect(periodRows.map((periodRow) => periodRow.canReopen)).toEqual([true, false])
  })

  it('returns no rows for a non-object or a missing period list', () => {
    expect(buildPeriodRows(null)).toEqual([])
    expect(buildPeriodRows({})).toEqual([])
  })

  it('parses a year inside the inclusive bounds and refuses the rest', () => {
    expect(parseYearText('2000')).toBe(ACCOUNTING_YEAR_MIN)
    expect(parseYearText('2099')).toBe(ACCOUNTING_YEAR_MAX)
    for (const badText of ['1999', '2100', 'abc', '2030.5', '']) {
      expect(parseYearText(badText)).toBeNull()
    }
  })

  it('reports the year error only for an invalid year', () => {
    expect(findYearError('2030')).toBe('')
    expect(findYearError('1999')).toBe(YEAR_INVALID_MESSAGE)
  })

  it('reads a valid year from the route query and ignores a missing or invalid one', () => {
    expect(readYearQuery({ year: '2031' })).toBe(2031)
    expect(readYearQuery({})).toBeNull()
    expect(readYearQuery({ year: 'foo' })).toBeNull()
  })

  it('builds the request params and the route query for a year', () => {
    expect(buildAccountingYearParams(2030)).toEqual({ year: 2030 })
    expect(buildAccountingYearParams(null)).toEqual({})
    expect(buildYearQuery(2030)).toEqual({ year: '2030' })
  })
})
