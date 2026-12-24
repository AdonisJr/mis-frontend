import { describe, it, expect } from 'vitest'
import {
  BIR_2316_COLUMNS,
  buildAnnualCsvCells,
  buildBir2316BatchItems,
  buildBir2316Csv,
  buildBir2316CsvFileName,
  buildBir2316Parties,
  buildBir2316Sections,
  buildBir2316Status,
} from '@/utils/bir2316Layout.js'

const EMPLOYER = { registered_name: 'SRPHS Inc.', address: '1 Lagoon St.', zip_code: '1000', tin: '123-456-789', branch_code: '000' }
const PRESENT = {
  gross_compensation: '60000.00',
  mwe_basic: '0.00',
  mwe_premiums: '0.00',
  thirteenth_month_and_other_benefits: '5000.00',
  de_minimis: '1000.00',
  employee_shares: '2500.00',
  other_non_taxable: '0.00',
  total_non_taxable: '8500.00',
  taxable_compensation: '51500.00',
  tax_withheld: '4000.00',
}

function buildEmployeeRow(overrides = {}) {
  return {
    employee: { id: 7, last_name: 'Dela Cruz', first_name: 'Juan', middle_name: 'Mata', suffix: 'Jr.', birth_date: '1990-05-01' },
    address: '5 Palm Ave.',
    tin: '987-654-321-000',
    schedule: 'with_previous_employer',
    period_from: '2030-01-01',
    period_to: '2030-12-31',
    separation_date: null,
    is_minimum_wage_earner: false,
    is_annualized: true,
    present: PRESENT,
    previous: { employer_name: 'Old School', employer_tin: '111-222-333-000', taxable_compensation: '10000.00', non_taxable_compensation: '0.00', tax_withheld: '500.00' },
    annual: { taxable_compensation: '61500.00', tax_due: '5200.00', total_tax_withheld: '4500.00', additional_tax: '700.00', tax_refund: '0.00' },
    ...overrides,
  }
}

describe('bir2316Layout', () => {
  it('lists the csv columns in order', () => {
    expect(BIR_2316_COLUMNS.map((column) => column.key)).toEqual([
      'tin', 'last_name', 'first_name', 'middle_name', 'period_from', 'period_to', 'gross_compensation', 'total_non_taxable',
      'taxable_compensation', 'previous_taxable_compensation', 'tax_due', 'tax_withheld', 'previous_tax_withheld', 'status',
    ])
  })

  it('writes the csv with formatted dates, tin, names and status', () => {
    const bir2316 = { year: 2030, employees: [buildEmployeeRow(), buildEmployeeRow({ is_annualized: false, previous: null, annual: null })] }
    const csvLines = buildBir2316Csv(bir2316).split('\r\n')
    expect(csvLines[0]).toBe(BIR_2316_COLUMNS.map((column) => column.label).join(','))
    expect(csvLines[1]).toBe('987654321000,DELA CRUZ,JUAN JR.,MATA,01/01/2030,12/31/2030,60000.00,8500.00,51500.00,10000.00,5200.00,4000.00,500.00,Annualized')
    expect(csvLines[2]).toBe('987654321000,DELA CRUZ,JUAN JR.,MATA,01/01/2030,12/31/2030,60000.00,8500.00,51500.00,,,4000.00,,Not annualized')
    expect(buildBir2316Csv({ year: 2030, employees: null })).toBe('')
    expect(buildBir2316CsvFileName(bir2316)).toBe('bir-2316-2030.csv')
  })

  it('builds the parties with and without a previous employer', () => {
    const withPrevious = buildBir2316Parties(buildEmployeeRow(), EMPLOYER)
    expect(withPrevious.map((party) => party.title)).toEqual(['Part I — Employee', 'Part II — Present employer', 'Part III — Previous employer'])
    expect(withPrevious[0].items.find((item) => item.label === 'Name').text).toBe('Dela Cruz, Juan Mata Jr.')
    expect(withPrevious[1].items[0].text).toBe('123-456-789-000')
    const withoutPrevious = buildBir2316Parties(buildEmployeeRow({ previous: null, separation_date: '2030-10-31' }), EMPLOYER)
    expect(withoutPrevious).toHaveLength(2)
    expect(withoutPrevious[0].items.find((item) => item.label === 'Separation date').text).toBe('Oct 31, 2030')
  })

  it('shows dashes for the annual boxes when annual and previous are null', () => {
    const [summary, nonTaxable] = buildBir2316Sections(buildEmployeeRow({ previous: null, annual: null }))
    const summaryTexts = Object.fromEntries(summary.lines.map((line) => [line.key, line.text]))
    expect(summaryTexts).toMatchObject({ present_gross: '₱60,000.00', previous_taxable: '—', annual_taxable: '—', tax_due: '—', total_withheld: '—' })
    expect(nonTaxable.title).toBe('Part IV-B — Non-taxable compensation')
    expect(nonTaxable.lines.at(-1)).toMatchObject({ key: 'total_non_taxable', text: '₱8,500.00' })
  })

  it('reports the annualization status and the MWE chip', () => {
    const annualized = buildBir2316Status(buildEmployeeRow())
    expect(annualized).toMatchObject({ isAnnualized: true, chip: null, note: '', mweChip: null })
    const notAnnualized = buildBir2316Status(buildEmployeeRow({ is_annualized: false, is_minimum_wage_earner: true }))
    expect(notAnnualized.chip.label).toBe('Not annualized')
    expect(notAnnualized.note).toBe('No year-end annualization for this employee. Figures come from posted payroll only.')
    expect(notAnnualized.mweChip.label).toBe('MWE')
  })

  it('blanks annual csv cells whose source is null and counts the batch', () => {
    const blankCells = buildAnnualCsvCells(buildEmployeeRow({ previous: null, annual: null }))
    expect(blankCells).toMatchObject({
      previous_taxable_compensation: '',
      previous_tax_withheld: '',
      annual_taxable_compensation: '',
      tax_due: '',
      additional_tax: '',
      tax_refund: '',
      gross_compensation: '60000.00',
    })
    expect(buildBir2316BatchItems({ employee_count: 3, totals: { not_annualized_count: 1 } }).map((item) => [item.label, item.text])).toEqual([
      ['Employees', '3'],
      ['Not annualized', '1'],
    ])
  })
})
