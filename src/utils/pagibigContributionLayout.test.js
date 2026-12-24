import { describe, it, expect } from 'vitest'
import {
  PAGIBIG_CONTRIBUTION_COLUMNS,
  PAGIBIG_CONTRIBUTION_SCREEN_COLUMNS,
  buildPagibigContributionCsv,
  buildPagibigContributionCsvFileName,
  buildPagibigContributionRows,
} from '@/utils/pagibigContributionLayout.js'

function buildReport(overrides = {}) {
  return {
    month: '2030-09',
    run_count: 1,
    employee_count: 1,
    employees: [
      {
        employee: { id: 7, last_name: 'Dela Cruz', first_name: 'Juan', middle_name: 'Mata', suffix: null },
        pagibig_mid: '1234-5678-9012',
        monthly_compensation: '10000.00',
        ee_share: '200.00',
        er_share: '200.00',
        total: '400.00',
      },
    ],
    totals: { ee_share: '200.00', er_share: '200.00', total: '400.00' },
    ...overrides,
  }
}

describe('pagibigContributionLayout', () => {
  it('lists the columns in the agency order', () => {
    expect(PAGIBIG_CONTRIBUTION_COLUMNS.map((column) => column.label)).toEqual([
      'Pag-IBIG MID No.', 'Last Name', 'First Name', 'Middle Name', 'Monthly Compensation', 'EE Share', 'ER Share', 'Total',
    ])
    expect(PAGIBIG_CONTRIBUTION_SCREEN_COLUMNS.map((column) => column.key)).toEqual(['pagibig_mid', 'name', 'monthly_compensation', 'ee_share', 'er_share', 'total'])
  })

  it('writes the exact csv text', () => {
    expect(buildPagibigContributionCsv(buildReport())).toBe(
      [
        'Pag-IBIG MID No.,Last Name,First Name,Middle Name,Monthly Compensation,EE Share,ER Share,Total',
        '123456789012,DELA CRUZ,JUAN,MATA,10000.00,200.00,200.00,400.00',
      ].join('\r\n'),
    )
  })

  it('builds screen rows and a total row', () => {
    const screenRows = buildPagibigContributionRows(buildReport())
    expect(screenRows.map((screenRow) => screenRow.key)).toEqual(['employee-7', 'total'])
    expect(screenRows[0]).toMatchObject({ pagibig_mid: '1234-5678-9012', monthly_compensation: '₱10,000.00' })
    expect(screenRows[1]).toMatchObject({ name: 'Total', total: '₱400.00', isTotal: true })
  })

  it('keeps only the total row and an empty csv when employees are hidden, and handles a zero month', () => {
    expect(buildPagibigContributionRows(buildReport({ employees: null })).map((screenRow) => screenRow.key)).toEqual(['total'])
    expect(buildPagibigContributionCsv(buildReport({ employees: null }))).toBe('')
    const zeroReport = buildReport({ run_count: 0, employees: [], totals: { ee_share: '0.00', er_share: '0.00', total: '0.00' } })
    expect(buildPagibigContributionRows(zeroReport)[0].total).toBe('₱0.00')
    expect(buildPagibigContributionCsv(zeroReport).split('\r\n')).toHaveLength(1)
  })

  it('names the csv file after the month', () => {
    expect(buildPagibigContributionCsvFileName(buildReport())).toBe('pagibig-mcrf-2030-09.csv')
  })
})
