import { describe, it, expect } from 'vitest'
import {
  PHILHEALTH_REMITTANCE_COLUMNS,
  PHILHEALTH_REMITTANCE_SCREEN_COLUMNS,
  buildPhilhealthRemittanceCsv,
  buildPhilhealthRemittanceCsvFileName,
  buildPhilhealthRemittanceRows,
} from '@/utils/philhealthRemittanceLayout.js'

function buildReport(overrides = {}) {
  return {
    month: '2030-09',
    run_count: 1,
    employee_count: 1,
    employees: [
      {
        employee: { id: 7, last_name: 'Dela Cruz', first_name: 'Juan', middle_name: null, suffix: 'Jr.' },
        philhealth_no: '12-345678901-2',
        basic_salary: '20000.00',
        ee_share: '500.00',
        er_share: '500.00',
        total: '1000.00',
      },
    ],
    totals: { ee_share: '500.00', er_share: '500.00', total: '1000.00' },
    ...overrides,
  }
}

describe('philhealthRemittanceLayout', () => {
  it('lists the columns in the agency order', () => {
    expect(PHILHEALTH_REMITTANCE_COLUMNS.map((column) => column.label)).toEqual([
      'PhilHealth Number', 'Last Name', 'First Name', 'Middle Name', 'Monthly Basic Salary', 'Personal Share', 'Employer Share', 'Total',
    ])
    expect(PHILHEALTH_REMITTANCE_SCREEN_COLUMNS.map((column) => column.key)).toEqual(['philhealth_no', 'name', 'basic_salary', 'ee_share', 'er_share', 'total'])
  })

  it('writes the exact csv text', () => {
    expect(buildPhilhealthRemittanceCsv(buildReport())).toBe(
      [
        'PhilHealth Number,Last Name,First Name,Middle Name,Monthly Basic Salary,Personal Share,Employer Share,Total',
        '123456789012,DELA CRUZ,JUAN JR.,,20000.00,500.00,500.00,1000.00',
      ].join('\r\n'),
    )
  })

  it('builds screen rows and a total row', () => {
    const screenRows = buildPhilhealthRemittanceRows(buildReport())
    expect(screenRows.map((screenRow) => screenRow.key)).toEqual(['employee-7', 'total'])
    expect(screenRows[0]).toMatchObject({ name: 'Dela Cruz, Juan Jr.', basic_salary: '₱20,000.00' })
    expect(screenRows[1]).toMatchObject({ name: 'Total', total: '₱1,000.00', basic_salary: '', isTotal: true })
  })

  it('keeps only the total row and an empty csv when employees are hidden, and handles a zero month', () => {
    expect(buildPhilhealthRemittanceRows(buildReport({ employees: null })).map((screenRow) => screenRow.key)).toEqual(['total'])
    expect(buildPhilhealthRemittanceCsv(buildReport({ employees: null }))).toBe('')
    const zeroReport = buildReport({ run_count: 0, employees: [], totals: { ee_share: '0.00', er_share: '0.00', total: '0.00' } })
    expect(buildPhilhealthRemittanceRows(zeroReport)[0].total).toBe('₱0.00')
    expect(buildPhilhealthRemittanceCsv(zeroReport).split('\r\n')).toHaveLength(1)
  })

  it('names the csv file after the month', () => {
    expect(buildPhilhealthRemittanceCsvFileName(buildReport())).toBe('philhealth-remittance-2030-09.csv')
  })
})
