import { describe, it, expect } from 'vitest'
import {
  buildClaimDetailLink,
  buildGovernmentAgingFooter,
  buildGovernmentAgingRows,
  buildGovernmentReceivablesCsv,
  buildGovernmentReceivablesParams,
  buildGovernmentTieOutPanel,
  buildReceivablesTotalRows,
  buildReceivablesTotalsFooter,
  createGovernmentReceivablesFilters,
} from '@/utils/governmentReceivablesDisplay.js'

const TOTALS = {
  assessed_total: '27000.00',
  claimed_total: '18000.00',
  collected_total: '9000.00',
  disallowed_total: '0.00',
  unclaimed_total: '9000.00',
  open_total: '9000.00',
  claim_difference_total: '-4500.00',
  outstanding_total: '18000.00',
}

const REPORT = {
  rows: [
    { school_year: { id: 2, name: '2026-2027' }, program: { id: 3, name: 'ESC grantee' }, ...TOTALS },
    { school_year: { id: 2, name: '2026-2027' }, program: null, ...TOTALS, claim_difference_total: '0.00' },
  ],
  totals: TOTALS,
  aging: {
    rows: [
      {
        claim_id: 5,
        claim_number: 'GC-000005',
        school_year: { id: 2, name: '2026-2027' },
        program: { id: 3, name: 'ESC grantee' },
        submitted_on: '2026-11-20',
        open_line_count: 2,
        days_0_30: '9000.00',
        days_31_60: '0.00',
        days_61_90: '0.00',
        over_90: '0.00',
        total: '9000.00',
      },
    ],
    totals: { days_0_30: '9000.00', days_31_60: '0.00', days_61_90: '0.00', over_90: '0.00', total: '9000.00' },
  },
  tie_out: { subledger_total: '9000.00', gl_balance: '9000.00', difference: '0.00', is_mapped: true },
}

describe('filters and params', () => {
  it('starts as of today with blank selects and converts strings to numbers', () => {
    const receivablesFilters = createGovernmentReceivablesFilters('2026-12-09')
    expect(receivablesFilters).toEqual({ asOf: '2026-12-09', schoolYearId: '', programId: '' })
    expect(buildGovernmentReceivablesParams(receivablesFilters)).toEqual({ as_of: '2026-12-09' })
    expect(buildGovernmentReceivablesParams({ asOf: '2026-12-09', schoolYearId: '2', programId: '3' })).toEqual({
      as_of: '2026-12-09',
      school_year_id: 2,
      discount_type_id: 3,
    })
    expect(buildGovernmentReceivablesParams({ asOf: '', schoolYearId: '', programId: '' })).toBeNull()
  })
})

describe('total rows and footer', () => {
  it('formats each amount, parenthesises a negative difference and names a null program (C11)', () => {
    const totalRows = buildReceivablesTotalRows(REPORT)
    expect(totalRows[0]).toMatchObject({
      school_year: '2026-2027',
      program: 'ESC grantee',
      assessed_total: '₱27,000.00',
      claim_difference_total: '(₱4,500.00)',
      isDifferenceNegative: true,
    })
    expect(totalRows[1]).toMatchObject({ program: 'No program', claim_difference_total: '₱0.00', isDifferenceNegative: false })
    expect(buildReceivablesTotalsFooter(REPORT)).toMatchObject({ outstanding_total: '₱18,000.00', claim_difference_total: '(₱4,500.00)' })
    expect(buildReceivablesTotalRows(null)).toEqual([])
  })
})

describe('aging rows, footer and link', () => {
  it('builds one row per claim, blanks zero buckets and links to the claim', () => {
    const agingRows = buildGovernmentAgingRows(REPORT)
    expect(agingRows[0]).toMatchObject({
      claim_number: 'GC-000005',
      submitted_on: 'Nov 20, 2026',
      open_line_count: 2,
      days_0_30: '₱9,000.00',
      days_31_60: '',
      total: '₱9,000.00',
    })
    expect(buildGovernmentAgingFooter(REPORT)).toMatchObject({ days_0_30: '₱9,000.00', total: '₱9,000.00' })
    expect(buildClaimDetailLink(agingRows[0])).toEqual({ name: 'GovernmentClaimDetail', params: { claimId: '5' } })
    expect(buildGovernmentAgingRows({})).toEqual([])
  })
})

describe('buildGovernmentTieOutPanel', () => {
  it('reports tied out', () => {
    const tiedPanel = buildGovernmentTieOutPanel(REPORT.tie_out)
    expect(tiedPanel).toMatchObject({
      agingTotalLabel: 'Subledger outstanding (all years and programs)',
      agingTotalText: '₱9,000.00',
      glBalanceText: '₱9,000.00',
      hasDifference: false,
      message: '',
    })
    expect(tiedPanel.chip.label).toBe('Tied out')
  })

  it('reports a difference', () => {
    const differencePanel = buildGovernmentTieOutPanel({ ...REPORT.tie_out, gl_balance: '8000.00', difference: '1000.00' })
    expect(differencePanel).toMatchObject({ hasDifference: true, differenceText: '₱1,000.00' })
    expect(differencePanel.chip.label).toBe('Difference')
  })

  it('reports not mapped (C11)', () => {
    const unmappedPanel = buildGovernmentTieOutPanel({ subledger_total: '9000.00', gl_balance: null, difference: null, is_mapped: false })
    expect(unmappedPanel).toMatchObject({
      glBalanceText: '—',
      differenceText: '—',
      message: 'Receivable – Government is not mapped, so the GL balance cannot be compared.',
    })
    expect(unmappedPanel.chip.label).toBe('Not mapped')
    expect(buildGovernmentTieOutPanel(null)).toBeNull()
  })
})

describe('buildGovernmentReceivablesCsv', () => {
  it('writes the totals section, an empty line, then the aging section, each with a Total row', () => {
    const csvLines = buildGovernmentReceivablesCsv(REPORT).split('\r\n')
    expect(csvLines[0]).toBe(
      'School year,Program,Assessed,Claimed,Collected,Disallowed,Unclaimed,Open on claims,Claimed vs current,Outstanding',
    )
    expect(csvLines[1]).toBe('2026-2027,ESC grantee,27000.00,18000.00,9000.00,0.00,9000.00,9000.00,-4500.00,18000.00')
    expect(csvLines[2]).toContain('No program')
    expect(csvLines[3]).toBe('Total,,27000.00,18000.00,9000.00,0.00,9000.00,9000.00,-4500.00,18000.00')
    expect(csvLines[4]).toBe('')
    expect(csvLines[5]).toBe('Claim no.,School year,Program,Submitted,Open lines,0–30,31–60,61–90,90+,Total')
    expect(csvLines[6]).toBe('GC-000005,2026-2027,ESC grantee,2026-11-20,2,9000.00,0.00,0.00,0.00,9000.00')
    expect(csvLines[7]).toBe('Total,,,,,9000.00,0.00,0.00,0.00,9000.00')
  })

  it('guards a program name that starts like a formula (C16)', () => {
    const formulaReport = { ...REPORT, rows: [{ ...REPORT.rows[0], program: { id: 9, name: '=SUM(1)' } }] }
    expect(buildGovernmentReceivablesCsv(formulaReport).split('\r\n')[1]).toContain("'=SUM(1)")
  })
})
