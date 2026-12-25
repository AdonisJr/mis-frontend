import { describe, it, expect } from 'vitest'
import {
  buildDepartmentColumns,
  buildRegisterColumns,
  buildRegisterCsv,
  buildRegisterCsvFileName,
  buildRegisterPrintItems,
  buildRegisterRows,
} from '@/utils/payrollRegisterDisplay.js'

const MONEY = {
  gross_pay: '1000.00',
  employee_shares: '0.00',
  withholding_tax: '20.00',
  deductions: '0.00',
  deferred: '0.00',
  net_pay: '-12.50',
  employer_shares: '40.00',
}

function buildRegister(overrides) {
  return {
    payroll_run: {
      id: 12,
      run_number: 'PR-000001',
      type: 'regular',
      status: 'approved',
      pay_period: { start_date: '2031-03-01', end_date: '2031-03-15' },
      pay_date: '2031-03-15',
    },
    columns: [
      { key: 'earning:BASIC', kind: 'earning', code: 'BASIC', name: 'Basic pay' },
      { key: 'employer_share:SSS', kind: 'employer_share', code: 'SSS', name: 'SSS' },
    ],
    rows: [
      {
        line_id: 5,
        employee: { id: 3, employee_no: 'E-3', last_name: 'Cruz', first_name: 'Ana', department: { id: 1, name: 'Math' } },
        amounts: { 'earning:BASIC': '1000.00', 'employer_share:SSS': '0.00' },
        ...MONEY,
      },
      {
        line_id: 6,
        employee: { id: 4, employee_no: 'E-4', last_name: '=SUM(A1)', first_name: 'Bo', department: null },
        amounts: { 'earning:BASIC': '5.00', 'employer_share:SSS': '40.00' },
        ...MONEY,
      },
    ],
    department_totals: [],
    totals: { employee_count: 2, amounts: { 'earning:BASIC': '1005.00', 'employer_share:SSS': '40.00' }, ...MONEY },
    ...overrides,
  }
}

describe('columns and rows', () => {
  it('orders employee, department, be columns, then money columns', () => {
    const columns = buildRegisterColumns(buildRegister())
    expect(columns.map((column) => column.key).slice(0, 4)).toEqual(['employee', 'department', 'amount-earning:BASIC', 'amount-employer_share:SSS'])
    expect(columns[3].label).toBe('SSS (employer)')
    expect(columns.slice(0, 2).every((column) => column.isAmount === false)).toBe(true)
    expect(columns.slice(2).every((column) => column.isAmount === true)).toBe(true)
    expect(columns.at(-1).key).toBe('money-employer_shares')
    expect(buildRegisterColumns(null)).toHaveLength(9)
  })

  it('suffixes an employer cost column once', () => {
    const columns = [
      { key: 'employer_cost:BENEFIT_PREMIUM', kind: 'employer_cost', name: 'Benefit premium' },
      { key: 'employer_cost:OTHER', kind: 'employer_cost', name: 'Benefit premium (employer)' },
    ]
    const labels = buildRegisterColumns(buildRegister({ columns })).slice(2, 4).map((column) => column.label)
    expect(labels).toEqual(['Benefit premium (employer)', 'Benefit premium (employer)'])
  })

  it('builds the department columns and the rows', () => {
    expect(buildDepartmentColumns(buildRegister()).slice(0, 3).map((column) => column.key)).toEqual(['label', 'count', 'amount-earning:BASIC'])
    const rows = buildRegisterRows(buildRegister())
    expect(rows[0].key).toBe('line-5')
    expect(rows[0].cells).toMatchObject({ employee: 'Cruz, Ana', department: 'Math', 'amount-earning:BASIC': '₱1,000.00', 'amount-employer_share:SSS': '' })
    expect(rows[1].cells.department).toBe('')
    expect(buildRegisterRows(null)).toEqual([])
  })
})

describe('buildRegisterCsv', () => {
  it('writes the header, one row per employee and a Total row (C12)', () => {
    const csvLines = buildRegisterCsv(buildRegister()).split('\r\n')
    expect(csvLines[0]).toBe(
      'Employee no.,Employee,Department,Basic pay,SSS (employer),Gross pay,Contributions,Tax,Other deductions,Deferred,Net pay,Employer shares',
    )
    expect(csvLines[1]).toBe('E-3,"Cruz, Ana",Math,1000.00,0.00,1000.00,0.00,20.00,0.00,0.00,-12.50,40.00')
    expect(csvLines[2].startsWith("E-4,\"'=SUM(A1), Bo\",,5.00,40.00")).toBe(true)
    expect(csvLines[3]).toBe(',Total,,1005.00,40.00,1000.00,0.00,20.00,0.00,0.00,-12.50,40.00')
    expect(csvLines).toHaveLength(4)
    expect(buildRegisterCsv(null)).toBe('')
  })
})

describe('file name and print items', () => {
  it('names the file with or without a run number', () => {
    expect(buildRegisterCsvFileName(buildRegister())).toBe('payroll-register-PR-000001.csv')
    const draftRun = { ...buildRegister().payroll_run, run_number: null }
    expect(buildRegisterCsvFileName(buildRegister({ payroll_run: draftRun }))).toBe('payroll-register-run-12.csv')
  })

  it('builds the print items and none without a register', () => {
    expect(buildRegisterPrintItems(buildRegister()).map((item) => `${item.label}: ${item.text}`)).toEqual([
      'Run no.: PR-000001',
      'Type: Regular',
      'Period: Mar 1, 2031 – Mar 15, 2031',
      'Pay date: Mar 15, 2031',
      'Status: Approved',
      'Employees: 2',
    ])
    expect(buildRegisterPrintItems(null)).toEqual([])
  })
})
