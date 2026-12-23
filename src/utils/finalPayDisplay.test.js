import { describe, it, expect } from 'vitest'
import {
  FINAL_PAY_WARNING_DAYS,
  LOAN_CLEARANCE_NOTE,
  buildFinalPayInfoItems,
  buildFinalPaySections,
  buildSeparatedEmployeeParams,
  buildSeparatedEmployeeRows,
  canCreateFinalPayRun,
  getFinalPayDueChip,
} from '@/utils/finalPayDisplay.js'

function buildFinalPay(overrides) {
  return {
    employee: { id: 5, employee_no: 'E-5', last_name: 'Reyes', first_name: 'Ana', department: 'Math' },
    separation_date: '2026-12-01',
    due_date: '2026-12-31',
    days_remaining: 12,
    is_overdue: false,
    salary_paid_through: '2026-11-30',
    thirteenth_month: { entitlement: '9833.33', paid_to_date: '0.00', due: '9833.33', exempt: '9833.33', taxable: '0.00' },
    leave_conversions: [],
    loans: [],
    open_deferral_total: '0.00',
    open_carried_days: 0,
    final_pay_run: null,
    ...overrides,
  }
}

describe('finalPayDisplay', () => {
  it('shows Released for an approved, posted or paid run whatever the days say', () => {
    for (const status of ['approved', 'posted', 'paid']) {
      const chip = getFinalPayDueChip(buildFinalPay({ days_remaining: -5, is_overdue: true, final_pay_run: { id: 1, run_number: 'PR-1', status } }))
      expect(chip.label).toBe('Released')
    }
  })

  it('shows the overdue days in danger', () => {
    expect(getFinalPayDueChip(buildFinalPay({ days_remaining: -1, is_overdue: true }))).toMatchObject({ label: 'Overdue by 1 day', colorClass: 'bg-danger-soft text-danger' })
    expect(getFinalPayDueChip(buildFinalPay({ days_remaining: -3, is_overdue: true })).label).toBe('Overdue by 3 days')
  })

  it('shows due today and the days left with the 7-day warning edge', () => {
    expect(FINAL_PAY_WARNING_DAYS).toBe(7)
    expect(getFinalPayDueChip(buildFinalPay({ days_remaining: 0 }))).toMatchObject({ label: 'Due today', colorClass: 'bg-warning-soft text-warning' })
    expect(getFinalPayDueChip(buildFinalPay({ days_remaining: 1 })).label).toBe('1 day left')
    expect(getFinalPayDueChip(buildFinalPay({ days_remaining: 7 }))).toMatchObject({ label: '7 days left', colorClass: 'bg-warning-soft text-warning' })
    expect(getFinalPayDueChip(buildFinalPay({ days_remaining: 8 }))).toMatchObject({ label: '8 days left', colorClass: 'bg-neutral-soft text-neutral' })
  })

  it('shows a dash when the day count is missing or not a whole number', () => {
    expect(getFinalPayDueChip(buildFinalPay({ days_remaining: undefined })).label).toBe('—')
    expect(getFinalPayDueChip(buildFinalPay({ days_remaining: '5' })).label).toBe('—')
    expect(getFinalPayDueChip(null).label).toBe('—')
  })

  it('builds the info items with dashes for a missing date', () => {
    const infoItems = buildFinalPayInfoItems(buildFinalPay({ salary_paid_through: null, open_carried_days: 2, open_deferral_total: '150.00' }))
    expect(infoItems.map((item) => item.text)).toEqual(['Dec 1, 2026', 'Dec 31, 2026', '—', '2', '₱150.00', 'Not created'])
    expect(buildFinalPayInfoItems(null)).toEqual([])
  })

  it('words the final pay run as not created, draft without a number, or its number', () => {
    const runText = (finalPayRun) => buildFinalPayInfoItems(buildFinalPay({ final_pay_run: finalPayRun })).at(-1).text
    expect(runText(null)).toBe('Not created')
    expect(runText({ id: 2, run_number: null, status: 'draft' })).toBe('Draft (not approved)')
    expect(runText({ id: 2, run_number: null, status: 'computed' })).toBe('Computed (not approved)')
    expect(runText({ id: 2, run_number: 'PR-000012', status: 'approved' })).toBe('PR-000012')
  })

  it('allows creating a run only when the summary says there is none', () => {
    expect(canCreateFinalPayRun(buildFinalPay({ final_pay_run: null }))).toBe(true)
    expect(canCreateFinalPayRun(buildFinalPay({ final_pay_run: { id: 1, run_number: null, status: 'draft' } }))).toBe(false)
    expect(canCreateFinalPayRun({})).toBe(false)
    expect(canCreateFinalPayRun(null)).toBe(false)
  })

  it('builds the 13th-month section alone when there is no leave or loan', () => {
    const sections = buildFinalPaySections(buildFinalPay())
    expect(sections.map((section) => section.key)).toEqual(['thirteenth'])
    expect(sections[0].rows.map((row) => row.amountText)).toEqual(['₱9,833.33', '₱0.00', '₱9,833.33'])
    expect(sections[0].rows[2].detail).toBe('Exempt ₱9,833.33 · Taxable ₱0.00')
  })

  it('builds the leave and loan sections, with a dash when no rate is in force', () => {
    const sections = buildFinalPaySections(
      buildFinalPay({
        leave_conversions: [
          { leave_type: { id: 1, code: 'SIL', name: 'Service incentive leave' }, days: '5.00', daily_rate: '1000.00', amount: '5000.00' },
          { leave_type: { id: 2, code: 'VL', name: 'Vacation leave' }, days: '2.00', daily_rate: null, amount: null },
        ],
        loans: [{ id: 7, pay_item_type: { code: 'SSS_LOAN', name: 'SSS loan' }, balance: '5000.00', available_balance: '3000.00' }],
      }),
    )
    expect(sections.map((section) => section.key)).toEqual(['thirteenth', 'leave', 'loans'])
    expect(sections[1].rows[0]).toMatchObject({ name: 'Service incentive leave', detail: '5.00 days × ₱1,000.00', amountText: '₱5,000.00' })
    expect(sections[1].rows[1]).toMatchObject({ detail: '2.00 days', amountText: '—' })
    expect(sections[2].rows[0]).toMatchObject({ name: 'SSS loan', detail: 'Loan balance ₱5,000.00', amountText: '₱3,000.00' })
    expect(LOAN_CLEARANCE_NOTE).toContain('Loans are collected up to the final net pay.')
  })

  it('builds the separated-employee params and rows', () => {
    expect(buildSeparatedEmployeeParams({ search: ' ana ', page: 2, status: 'active' })).toEqual({ page: 2, search: 'ana', status: 'separated' })
    const [employeeRow] = buildSeparatedEmployeeRows([
      { id: 5, employee_no: 'E-5', last_name: 'Reyes', first_name: 'Ana', department: { id: 1, name: 'Math' }, position: null },
    ])
    expect(employeeRow).toMatchObject({ key: 'employee-5', id: 5, employeeNo: 'E-5', nameText: 'Reyes, Ana', departmentText: 'Math', positionText: '—' })
  })
})
