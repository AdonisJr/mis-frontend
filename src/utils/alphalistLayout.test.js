import { describe, it, expect } from 'vitest'
import {
  ALPHALIST_COLUMNS,
  buildAlphalistCsv,
  buildAlphalistCsvFileName,
  buildAlphalistRows,
  buildAlphalistTabs,
  findAlphalistSchedule,
} from '@/utils/alphalistLayout.js'

function buildEmployeeRow(employeeId, lastName) {
  return {
    employee: { id: employeeId, last_name: lastName, first_name: 'Juan', middle_name: null, suffix: null },
    tin: '987-654-321-000',
    period_from: '2030-01-01',
    period_to: '2030-10-31',
    present: { gross_compensation: '60000.00', total_non_taxable: '8500.00', taxable_compensation: '51500.00', tax_withheld: '4000.00' },
    previous: null,
    annual: { taxable_compensation: '51500.00', tax_due: '4000.00', total_tax_withheld: '4000.00', additional_tax: '0.00', tax_refund: '0.00' },
  }
}

const TOTALS = { gross_compensation: '120000.00', total_non_taxable: '17000.00', taxable_compensation: '103000.00', tax_withheld: '8000.00' }
const EMPTY_TOTALS = { gross_compensation: '0.00', total_non_taxable: '0.00', taxable_compensation: '0.00', tax_withheld: '0.00' }

function buildAlphalist() {
  return {
    year: 2030,
    schedules: [
      { key: 'separated', label: 'Employees separated during the year', employee_count: 2, employees: [buildEmployeeRow(1, 'Abad'), buildEmployeeRow(2, 'Cruz')], totals: TOTALS },
      { key: 'minimum_wage', label: 'Minimum wage earners', employee_count: 0, employees: [], totals: EMPTY_TOTALS },
      { key: 'with_previous_employer', label: 'Employees with previous employer(s) within the year', employee_count: 1, employees: null, totals: TOTALS },
    ],
    totals: { employee_count: 3, ...TOTALS },
  }
}

describe('alphalistLayout', () => {
  it('lists the columns in order', () => {
    expect(ALPHALIST_COLUMNS.map((column) => column.label)).toEqual([
      'Seq No', 'TIN', 'Last Name', 'First Name', 'Middle Name', 'Employment From', 'Employment To', 'Gross Compensation',
      'Non-Taxable Compensation', 'Taxable Compensation Present', 'Taxable Compensation Previous', 'Total Taxable Compensation',
      'Tax Due', 'Tax Withheld Present', 'Tax Withheld Previous', 'Additional Tax', 'Refund',
    ])
  })

  it('writes the csv with a running seq no and formatted cells', () => {
    const csvLines = buildAlphalistCsv(findAlphalistSchedule(buildAlphalist(), 'separated')).split('\r\n')
    expect(csvLines).toHaveLength(3)
    expect(csvLines[1]).toBe('1,987654321000,ABAD,JUAN,,01/01/2030,10/31/2030,60000.00,8500.00,51500.00,,51500.00,4000.00,4000.00,,0.00,0.00')
    expect(csvLines[2].startsWith('2,987654321000,CRUZ')).toBe(true)
  })

  it('lists the tabs in the order be sends them', () => {
    expect(buildAlphalistTabs(buildAlphalist())).toEqual([
      { key: 'separated', label: 'Employees separated during the year' },
      { key: 'minimum_wage', label: 'Minimum wage earners' },
      { key: 'with_previous_employer', label: 'Employees with previous employer(s) within the year' },
    ])
    expect(buildAlphalistTabs(null)).toEqual([])
  })

  it('builds the rows and the total row of one schedule', () => {
    const screenRows = buildAlphalistRows(findAlphalistSchedule(buildAlphalist(), 'separated'))
    expect(screenRows.map((screenRow) => screenRow.key)).toEqual(['employee-1', 'employee-2', 'total'])
    expect(screenRows[0]).toMatchObject({ seq: 1, name: 'Abad, Juan', period_from: 'Jan 1, 2030', gross_compensation: '₱60,000.00', previous_taxable_compensation: '—' })
    expect(screenRows[2]).toMatchObject({ name: 'Total', gross_compensation: '₱120,000.00', tax_withheld: '₱8,000.00', seq: '', tin: '' })
  })

  it('handles a hidden schedule, an empty schedule and an unknown key', () => {
    const alphalist = buildAlphalist()
    const hiddenSchedule = findAlphalistSchedule(alphalist, 'with_previous_employer')
    expect(buildAlphalistRows(hiddenSchedule).map((screenRow) => screenRow.key)).toEqual(['total'])
    expect(buildAlphalistCsv(hiddenSchedule)).toBe('')
    const emptySchedule = findAlphalistSchedule(alphalist, 'minimum_wage')
    expect(buildAlphalistRows(emptySchedule)).toEqual([])
    expect(buildAlphalistCsv(emptySchedule).split('\r\n')).toHaveLength(1)
    expect(findAlphalistSchedule(alphalist, 'nope')).toBeNull()
    expect(buildAlphalistRows(null)).toEqual([])
  })

  it('names the csv file after the schedule and the year', () => {
    expect(buildAlphalistCsvFileName(buildAlphalist(), 'separated')).toBe('alphalist-separated-2030.csv')
  })
})
