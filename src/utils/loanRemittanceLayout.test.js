import { describe, it, expect } from 'vitest'
import {
  LOAN_AGENCY_OPTIONS,
  LOAN_REMITTANCE_COLUMNS,
  LOAN_REMITTANCE_SCREEN_COLUMNS,
  buildLoanRemittanceCsv,
  buildLoanRemittanceCsvFileName,
  buildLoanRemittanceParams,
  buildLoanRemittanceRows,
} from '@/utils/loanRemittanceLayout.js'

const EMPLOYEE = { id: 7, last_name: 'Dela Cruz', first_name: 'Juan', middle_name: null, suffix: null }

function buildLoanRow(agency, loanId, amount) {
  return {
    employee: EMPLOYEE,
    agency,
    agency_number: agency === 'sss' ? '34-1234567-8' : '1234-5678-9012',
    loan: { id: loanId, principal: '12000.00', start_date: '2030-01-15', balance: '9000.00' },
    amount,
  }
}

function buildReport(overrides = {}) {
  return {
    month: '2030-09',
    run_count: 1,
    agency: null,
    employee_count: 1,
    employees: [buildLoanRow('sss', 3, '500.00'), buildLoanRow('pagibig', 4, '250.00')],
    totals: { sss: '500.00', pagibig: '250.00', total: '750.00' },
    ...overrides,
  }
}

describe('loanRemittanceLayout', () => {
  it('lists the columns in the agency order', () => {
    expect(LOAN_REMITTANCE_COLUMNS.map((column) => column.label)).toEqual([
      'Agency', 'ID Number', 'Last Name', 'First Name', 'Middle Name', 'Loan ID', 'Loan Date', 'Loan Amount', 'Balance', 'Amount Deducted',
    ])
    expect(LOAN_REMITTANCE_SCREEN_COLUMNS.map((column) => column.key)).toEqual([
      'agency', 'agency_number', 'name', 'loan_id', 'loan_start_date', 'principal', 'balance', 'amount',
    ])
    expect(LOAN_AGENCY_OPTIONS.map((agencyOption) => agencyOption.value)).toEqual(['', 'sss', 'pagibig'])
  })

  it('writes the exact csv text with the loan fields picked from loan', () => {
    expect(buildLoanRemittanceCsv(buildReport())).toBe(
      [
        'Agency,ID Number,Last Name,First Name,Middle Name,Loan ID,Loan Date,Loan Amount,Balance,Amount Deducted',
        'SSS,3412345678,DELA CRUZ,JUAN,,3,01/15/2030,12000.00,9000.00,500.00',
        'Pag-IBIG,123456789012,DELA CRUZ,JUAN,,4,01/15/2030,12000.00,9000.00,250.00',
      ].join('\r\n'),
    )
  })

  it('builds unique row keys for two loans of one employee and the three total rows', () => {
    const screenRows = buildLoanRemittanceRows(buildReport())
    const rowKeys = screenRows.map((screenRow) => screenRow.key)
    expect(rowKeys).toEqual(['loan-3', 'loan-4', 'total-sss', 'total-pagibig', 'total'])
    expect(new Set(rowKeys).size).toBe(rowKeys.length)
    expect(screenRows[0]).toMatchObject({ agency: 'SSS', loan_start_date: 'Jan 15, 2030', principal: '₱12,000.00', amount: '₱500.00' })
    expect(screenRows.slice(2).map((screenRow) => [screenRow.name, screenRow.amount])).toEqual([
      ['SSS total', '₱500.00'],
      ['Pag-IBIG total', '₱250.00'],
      ['Total', '₱750.00'],
    ])
  })

  it('keeps only the total rows and an empty csv when employees are hidden, and handles a zero month', () => {
    const hiddenReport = buildReport({ employees: null })
    expect(buildLoanRemittanceRows(hiddenReport).map((screenRow) => screenRow.key)).toEqual(['total-sss', 'total-pagibig', 'total'])
    expect(buildLoanRemittanceCsv(hiddenReport)).toBe('')
    const zeroReport = buildReport({ run_count: 0, employees: [], totals: { sss: '0.00', pagibig: '0.00', total: '0.00' } })
    expect(buildLoanRemittanceRows(zeroReport)[2].amount).toBe('₱0.00')
    expect(buildLoanRemittanceCsv(zeroReport).split('\r\n')).toHaveLength(1)
  })

  it('names the csv file after the month and the agency filter', () => {
    expect(buildLoanRemittanceCsvFileName(buildReport())).toBe('loan-remittance-2030-09.csv')
    expect(buildLoanRemittanceCsvFileName(buildReport({ agency: 'sss' }))).toBe('loan-remittance-sss-2030-09.csv')
  })

  it('builds the request params and leaves the agency out unless it is sss or pagibig', () => {
    expect(buildLoanRemittanceParams({ year: '2030', month: '9', agency: '' })).toEqual({ year: 2030, month: 9 })
    expect(buildLoanRemittanceParams({ year: '2030', month: '9', agency: 'pagibig' })).toEqual({ year: 2030, month: 9, agency: 'pagibig' })
    expect(buildLoanRemittanceParams({ year: '2030', month: '9', agency: 'bir' })).toEqual({ year: 2030, month: 9 })
    for (const invalidFilters of [{ year: '1999', month: '9' }, { year: '2030', month: '13' }, { year: 'abc', month: '9' }, { year: '2030', month: 'abc' }]) {
      expect(buildLoanRemittanceParams(invalidFilters)).toBeNull()
    }
  })
})
