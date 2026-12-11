import { describe, it, expect } from 'vitest'
import {
  ROW_COLUMNS_BY_AGENCY,
  STATUTORY_AGENCY_OPTIONS,
  buildActivateVersionMessage,
  buildDeleteVersionMessage,
  buildPreviewNotes,
  buildPreviewRows,
  formatEffectivePeriod,
  formatPercent,
  formatRowCell,
  getAgencyLabel,
  getVersionStatusChip,
  listGroupApiRows,
  readAgencyQuery,
} from '@/utils/statutoryTableDisplay.js'

const PREVIEW = {
  monthly_basic_salary: '25000.00',
  pay_date: '2026-12-11',
  frequency: 'semi_monthly',
  sss: { msc: '25000.00', ee_share: '1250.00', er_share: '2500.00', ec: '30.00', mpf_ee: '0.00', mpf_er: '0.00' },
  philhealth: { basis: '25000.00', premium: '1250.00', ee_share: '625.00', er_share: '625.00' },
  pagibig: { basis: '10000.00', ee_share: '200.00', er_share: '200.00' },
  withholding_tax: { frequency: 'semi_monthly', taxable_compensation: '10000.00', tax: '500.00' },
  totals: { ee_total: '2575.00', er_total: '3355.00' },
}

describe('statutoryTableDisplay', () => {
  it('lists the agencies and labels them, unknown giving a dash', () => {
    expect(STATUTORY_AGENCY_OPTIONS.map((option) => option.value)).toEqual(['sss', 'philhealth', 'pagibig', 'bir_withholding'])
    expect(getAgencyLabel('pagibig')).toBe('Pag-IBIG')
    expect(getAgencyLabel('foo')).toBe('—')
  })

  it('reads the agency query and falls back to sss', () => {
    expect(readAgencyQuery('philhealth')).toBe('philhealth')
    expect(readAgencyQuery('foo')).toBe('sss')
    expect(readAgencyQuery(undefined)).toBe('sss')
  })

  it('builds status chips', () => {
    expect(getVersionStatusChip('active')).toEqual({ label: 'Active', colorClass: 'bg-success-soft text-success' })
    expect(getVersionStatusChip('draft')).toEqual({ label: 'Draft', colorClass: 'bg-neutral-soft text-neutral' })
  })

  it('formats the effective period, open-ended or closed', () => {
    expect(formatEffectivePeriod({ effective_from: '2025-01-01', effective_to: null })).toBe('Jan 1, 2025 – Open-ended')
    expect(formatEffectivePeriod({ effective_from: '2025-01-01', effective_to: '2025-12-31' })).toBe('Jan 1, 2025 – Dec 31, 2025')
  })

  it('formats percents from 2-decimal strings', () => {
    expect(formatPercent('5.00')).toBe('5.00%')
    expect(formatPercent(null)).toBe('—')
    expect(formatPercent('abc')).toBe('—')
  })

  it('formats row cells by kind', () => {
    const [fromColumn, toColumn] = ROW_COLUMNS_BY_AGENCY.sss
    expect(formatRowCell({ range_from: '1250.00' }, fromColumn)).toBe('₱1,250.00')
    expect(formatRowCell({ range_to: null }, toColumn)).toBe('and above')
    expect(formatRowCell({ rate_percent: '5.00' }, ROW_COLUMNS_BY_AGENCY.philhealth[0])).toBe('5.00%')
  })

  it('keeps the exact row keys of each agency', () => {
    const keysOf = (agency) => ROW_COLUMNS_BY_AGENCY[agency].map((column) => column.key)
    expect(keysOf('sss')).toEqual(['range_from', 'range_to', 'msc', 'ee_share', 'er_share', 'ec', 'mpf_ee', 'mpf_er'])
    expect(keysOf('philhealth')).toEqual(['rate_percent', 'income_floor', 'income_ceiling'])
    expect(keysOf('pagibig')).toEqual(['low_salary_ceiling', 'ee_low_rate_percent', 'ee_rate_percent', 'er_rate_percent', 'max_fund_salary'])
    expect(keysOf('bir_withholding')).toEqual(['range_from', 'range_to', 'base_tax', 'rate_percent', 'excess_over'])
  })

  it('lists group rows, BIR by frequency in order', () => {
    const birVersion = {
      agency: 'bir_withholding',
      rows: [
        { frequency: 'daily', range_from: '0.00' },
        { frequency: 'monthly', range_from: '0.00' },
        { frequency: 'monthly', range_from: '20833.01' },
      ],
    }
    expect(listGroupApiRows(birVersion, 'monthly').map((row) => row.range_from)).toEqual(['0.00', '20833.01'])
    expect(listGroupApiRows({ agency: 'sss', rows: [{ id: 1 }, { id: 2 }] }, 'brackets')).toHaveLength(2)
  })

  it('builds the 7 preview rows straight from the server strings', () => {
    const previewRows = buildPreviewRows(PREVIEW)
    expect(previewRows.map((row) => row.key)).toEqual(['sss', 'sss_mpf', 'sss_ec', 'philhealth', 'pagibig', 'withholding_tax', 'total'])
    expect(previewRows[2]).toMatchObject({ employee: '—', employer: '₱30.00' })
    expect(previewRows[6]).toMatchObject({ employee: '₱2,575.00', employer: '₱3,355.00' })
    expect(buildPreviewRows(null)).toEqual([])
  })

  it('builds the 4 preview notes', () => {
    expect(buildPreviewNotes(PREVIEW)).toEqual([
      'SSS MSC ₱25,000.00',
      'PhilHealth basis ₱25,000.00, premium ₱1,250.00',
      'Pag-IBIG basis ₱10,000.00',
      'Taxable per semi-monthly pay ₱10,000.00',
    ])
    expect(buildPreviewNotes(undefined)).toEqual([])
  })

  it('builds the activate and delete messages', () => {
    const version = { agency: 'sss', effective_from: '2026-01-01', effective_to: null }
    expect(buildActivateVersionMessage(version)).toBe(
      'Activate the SSS table effective Jan 1, 2026 – Open-ended? The current active version will end the day before, and active versions cannot be edited or deleted.',
    )
    expect(buildDeleteVersionMessage(version)).toBe('Delete the draft SSS table effective Jan 1, 2026 – Open-ended?')
  })
})
