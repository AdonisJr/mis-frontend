import { describe, it, expect } from 'vitest'
import {
  REGISTER_MONEY_COLUMNS,
  buildAmountCells,
  buildDepartmentTotalRows,
  buildGrandTotalRow,
  buildRunTotalItems,
} from '@/utils/payrollTotals.js'

const COLUMNS = [
  { key: 'earning:BASIC', kind: 'earning', code: 'BASIC', name: 'Basic pay' },
  { key: 'deduction:LOAN', kind: 'deduction', code: 'LOAN', name: 'Loan' },
]
const MONEY = {
  gross_pay: '1000.00',
  employee_shares: '0.00',
  withholding_tax: '20.00',
  deductions: '10.00',
  deferred: '0.00',
  net_pay: '970.00',
  employer_shares: '40.00',
}

function buildRegister() {
  return {
    columns: COLUMNS,
    department_totals: [
      { department: { id: 1, name: 'Math' }, employee_count: 1, amounts: { 'earning:BASIC': '600.00', 'deduction:LOAN': '0.00' }, ...MONEY },
      { department: null, employee_count: 1, amounts: { 'earning:BASIC': '400.00', 'deduction:LOAN': '5.00' }, ...MONEY },
    ],
    // be's value; the rows above deliberately do not add up to it
    totals: { employee_count: 2, amounts: { 'earning:BASIC': '1234.00', 'deduction:LOAN': '5.00' }, ...MONEY, gross_pay: '9999.00' },
  }
}

describe('buildRunTotalItems', () => {
  it('formats be totals once computed and returns nothing before', () => {
    const totals = { gross_pay: '1000.00', employee_shares: '50.00', withholding_tax: '20.00', deductions: '10.00', net_pay: '920.00', employer_shares: '60.00', deferred: '500.00' }
    const items = buildRunTotalItems({ computed_at: '2031-03-14T02:00:00Z', totals })
    expect(items.map((item) => `${item.label}: ${item.text}`)).toEqual([
      'Gross pay: ₱1,000.00',
      'Employee contributions: ₱50.00',
      'Withholding tax: ₱20.00',
      'Other deductions: ₱10.00',
      'Net pay: ₱920.00',
      'Employer contributions: ₱60.00',
      'Deferred: ₱500.00',
    ])
    expect(buildRunTotalItems({ computed_at: null, totals })).toEqual([])
    expect(REGISTER_MONEY_COLUMNS).toHaveLength(7)
  })
})

describe('buildAmountCells', () => {
  it('blanks zero, dashes a missing key and shows a negative amount', () => {
    const cells = buildAmountCells(COLUMNS, { amounts: { 'earning:BASIC': '-12.50', 'deduction:LOAN': '0.00' }, ...MONEY })
    expect(cells['amount-earning:BASIC']).toBe('−₱12.50')
    expect(cells['amount-deduction:LOAN']).toBe('')
    expect(cells['money-gross_pay']).toBe('₱1,000.00')
    expect(cells['money-deferred']).toBe('')
    expect(buildAmountCells(COLUMNS, { amounts: {} })['amount-earning:BASIC']).toBe('—')
  })
})

describe('buildDepartmentTotalRows', () => {
  it('labels a null department and keeps be figures', () => {
    const rows = buildDepartmentTotalRows(buildRegister())
    expect(rows[0]).toMatchObject({ key: 'department-1', cells: { label: 'Math', count: '1', 'amount-earning:BASIC': '₱600.00' } })
    expect(rows[1].cells.label).toBe('No department')
    expect(rows[1].key).toBe('department-none')
    expect(buildDepartmentTotalRows(null)).toEqual([])
  })
})

describe('buildGrandTotalRow', () => {
  it('shows be total as sent even when the rows do not add up to it, and null without a register', () => {
    const totalRow = buildGrandTotalRow(buildRegister())
    expect(totalRow.key).toBe('grand-total')
    expect(totalRow.cells).toMatchObject({
      employee: 'Total',
      department: '2 employees',
      'amount-earning:BASIC': '₱1,234.00',
      'money-gross_pay': '₱9,999.00',
    })
    expect(buildGrandTotalRow(null)).toBeNull()
  })
})
