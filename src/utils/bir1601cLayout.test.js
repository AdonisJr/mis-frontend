import { describe, it, expect } from 'vitest'
import {
  BIR_1601C_COLUMNS,
  BIR_1601C_LINES,
  buildBir1601cCsv,
  buildBir1601cCsvFileName,
  buildBir1601cRows,
} from '@/utils/bir1601cLayout.js'

function buildReport(overrides = {}) {
  return {
    month: '2030-09',
    run_count: 1,
    employee_count: 2,
    compensation: {
      gross_compensation: '50000.00',
      mwe_basic: '0.00',
      mwe_premiums: '0.00',
      thirteenth_month_and_other_benefits: '0.00',
      de_minimis: '1000.00',
      employee_shares: '2500.00',
      other_non_taxable: '0.00',
      total_non_taxable: '3500.00',
      taxable_compensation: '46500.00',
    },
    tax_withheld: '4000.00',
    adjustments: '-100.00',
    tax_to_remit: '3900.00',
    ...overrides,
  }
}

describe('bir1601cLayout', () => {
  it('lists the twelve lines in order', () => {
    expect(BIR_1601C_LINES.map((line) => line.key)).toEqual([
      'gross_compensation', 'mwe_basic', 'mwe_premiums', 'thirteenth_month_and_other_benefits', 'de_minimis', 'employee_shares',
      'other_non_taxable', 'total_non_taxable', 'taxable_compensation', 'tax_withheld', 'adjustments', 'tax_to_remit',
    ])
    expect(BIR_1601C_LINES.filter((line) => line.isCompensation)).toHaveLength(9)
    expect(BIR_1601C_COLUMNS.map((column) => column.label)).toEqual(['Item', 'Amount'])
  })

  it('writes the exact csv text', () => {
    const csvLines = buildBir1601cCsv(buildReport()).split('\r\n')
    expect(csvLines).toHaveLength(13)
    expect(csvLines[0]).toBe('Item,Amount')
    expect(csvLines[1]).toBe('Total amount of compensation,50000.00')
    expect(csvLines[11]).toBe('Adjustment of taxes withheld from previous months,-100.00')
    expect(csvLines[12]).toBe('Tax required to be remitted,3900.00')
  })

  it('reads the rows from compensation and the top-level keys, with a dash for a missing value', () => {
    const screenRows = buildBir1601cRows(buildReport({ tax_to_remit: undefined }))
    expect(screenRows).toHaveLength(12)
    expect(screenRows[0]).toMatchObject({ key: 'gross_compensation', amount: '₱50,000.00' })
    expect(screenRows[10]).toMatchObject({ key: 'adjustments', amount: '−₱100.00' })
    expect(screenRows[11]).toMatchObject({ key: 'tax_to_remit', amount: '—' })
    expect(buildBir1601cRows(null)).toEqual([])
    expect(buildBir1601cCsv(null)).toBe('')
  })

  it('names the csv file after the month', () => {
    expect(buildBir1601cCsvFileName(buildReport())).toBe('bir-1601c-2030-09.csv')
  })
})
