import { describe, it, expect } from 'vitest'
import {
  PAYROLL_ADJUSTMENT_COLUMNS,
  PAYROLL_LINE_COLUMNS,
  PAYROLL_EXCLUSION_COLUMNS,
  buildAdjustmentRows,
  buildBlockingNotice,
  buildExclusionRows,
  buildFlagChips,
  buildLineInfoItems,
  buildLineSections,
  buildMissingEmployeeRows,
  buildPayrollLineRows,
  formatRateText,
} from '@/utils/payrollLineDisplay.js'

const EMPLOYEE = { id: 3, employee_no: 'E-3', last_name: 'Cruz', first_name: 'Ana', department: { id: 1, name: 'Math' } }

function buildLine(overrides) {
  return {
    id: 5,
    employee: EMPLOYEE,
    pay_basis: 'monthly',
    gross_pay: '1000.00',
    employee_shares: '50.00',
    withholding_tax: '20.00',
    deductions: '10.00',
    deferred: '500.00',
    net_pay: '920.00',
    previous_net_pay: null,
    net_change_percent: null,
    flags: [],
    blockers: [],
    ...overrides,
  }
}

describe('buildFlagChips', () => {
  it('labels and colors every flag and blocker code', () => {
    const chips = buildFlagChips(
      buildLine({
        blockers: ['missing_pay_basis', 'missing_rate', 'missing_work_schedule', 'missing_pay_schedule', 'negative_net'],
        flags: [
          'net_change',
          'new_employee',
          'zero_net',
          'deferred_deductions',
          'missing_time_out',
          'no_time_records',
          'days_assumed',
          'rate_starts_late',
        ],
        net_change_percent: '25.30',
      }),
    )
    expect(chips.map((chip) => chip.label)).toEqual([
      'No pay basis',
      'No pay rate',
      'No work schedule',
      'No pay schedule',
      'Negative net',
      'Net +25.30%',
      'New employee',
      'Zero net',
      'Deferred ₱500.00',
      'Missing out-tap',
      'No card or taps',
      'Days assumed',
      'Rate starts late',
    ])
    expect(chips[0].colorClass).toContain('danger')
    expect(chips[5].colorClass).toContain('warning')
    expect(chips[6].colorClass).toContain('neutral')
    expect(chips[11].colorClass).toContain('neutral')
  })

  it('signs the change percent and covers a null percent and unknown codes (C10)', () => {
    expect(buildFlagChips(buildLine({ flags: ['net_change'], net_change_percent: '-30.00' }))[0].label).toBe('Net -30.00%')
    expect(buildFlagChips(buildLine({ flags: ['net_change'] }))[0].label).toBe('Net changed')
    const unknown = buildFlagChips(buildLine({ flags: ['odd_flag'], blockers: ['odd_blocker'] }))
    expect(unknown.map((chip) => chip.label)).toEqual(['odd blocker', 'odd flag'])
    expect(unknown[0].colorClass).toContain('danger')
    expect(buildFlagChips(null)).toEqual([])
  })
})

describe('buildPayrollLineRows', () => {
  it('formats zero and negative amounts and a missing previous net (C5)', () => {
    const rows = buildPayrollLineRows([
      buildLine({ gross_pay: '0.00', net_pay: '-12.50', previous_net_pay: '900.00' }),
      buildLine({ id: 6 }),
    ])
    expect(rows[0]).toMatchObject({
      key: 'line-5',
      id: 5,
      employeeId: 3,
      employeeName: 'Cruz, Ana',
      employeeNo: 'E-3',
      departmentText: 'Math',
      grossText: '₱0.00',
      netText: '−₱12.50',
      previousText: '₱900.00',
    })
    expect(rows[1].previousText).toBe('—')
    expect(buildPayrollLineRows(undefined)).toEqual([])
  })
})

describe('payment columns of a line row', () => {
  it('shows the method, the paid date and whether Mark paid applies (C14)', () => {
    const payableRow = buildPayrollLineRows([buildLine({ payment_method: 'bank', is_paid: false, paid_on: null })])[0]
    expect(payableRow).toMatchObject({ paymentText: 'Bank', isPaid: false, paidText: '', canMarkPaid: true })
    const paidRow = buildPayrollLineRows([buildLine({ payment_method: 'cash', is_paid: true, paid_on: '2030-09-20' })])[0]
    expect(paidRow).toMatchObject({ paymentText: 'Cash', isPaid: true, paidText: 'Paid Sep 20, 2030', canMarkPaid: false })
    const zeroRow = buildPayrollLineRows([buildLine({ net_pay: '0.00', payment_method: 'bank', is_paid: false })])[0]
    expect(zeroRow.canMarkPaid).toBe(false)
    expect(buildPayrollLineRows([buildLine({ payment_method: null })])[0].paymentText).toBe('—')
    expect(PAYROLL_LINE_COLUMNS.map((column) => column.key)).toContain('payment')
  })
})

describe('buildBlockingNotice', () => {
  it('words 0, 1 and 3 blocked employees', () => {
    expect(buildBlockingNotice({ blocked_line_count: 0 })).toBe('')
    expect(buildBlockingNotice({ blocked_line_count: 1 })).toBe('1 employee blocks approval. Fix the record and recompute, or exclude them.')
    expect(buildBlockingNotice({ blocked_line_count: 3 })).toBe('3 employees block approval. Fix the records and recompute, or exclude them.')
  })
})

describe('buildLineSections', () => {
  it('groups items into the four sections and leaves empty ones out', () => {
    const sections = buildLineSections({
      items: [
        { id: 1, kind: 'earning', name: 'Basic', amount: '1000.00', quantity: null, rate: null },
        { id: 2, kind: 'attendance', name: 'Absences', amount: '-50.00' },
        { id: 3, kind: 'employee_share', name: 'SSS', amount: '20.00' },
        { id: 4, kind: 'tax', name: 'Tax', amount: '30.00' },
        { id: 5, kind: 'deduction', name: 'Loan', amount: '100.00', deferred_amount: '500.00' },
        { id: 6, kind: 'employer_share', name: 'SSS ER', amount: '40.00' },
      ],
    })
    expect(sections.map((section) => section.title)).toEqual(['Earnings', 'Absences and tardiness', 'Deductions', 'Employer shares'])
    expect(sections[2].rows.map((row) => row.name)).toEqual(['SSS', 'Tax', 'Loan'])
    expect(sections[2].rows[2].deferredText).toBe('Deferred ₱500.00')
    expect(sections[1].rows[0].amountText).toBe('−₱50.00')
    expect(buildLineSections({ items: [{ id: 1, kind: 'earning', name: 'Basic', amount: '1.00' }] })).toHaveLength(1)
    expect(buildLineSections(null)).toEqual([])
  })

  it('puts an unknown kind in Other and shows quantity, unit, rate and remarks', () => {
    const sections = buildLineSections({
      items: [
        { id: 1, kind: 'mystery', name: 'Odd', amount: '5.00' },
        { id: 2, kind: 'earning', name: 'Overtime', amount: '431.03', quantity: '2.00', unit: 'hour', rate: '215.5173', remarks: 'Regular OT' },
        { id: 3, kind: 'earning', name: 'Day', amount: '10.00', quantity: '1.00', unit: 'day', rate: '10.0000' },
      ],
    })
    expect(sections.map((section) => section.title)).toEqual(['Earnings', 'Other'])
    expect(sections[0].rows[0].detailText).toBe('2.00 hours at ₱215.5173 · Regular OT')
    expect(sections[0].rows[1].detailText).toBe('1.00 day at ₱10.00')
    expect(sections[1].rows[0].name).toBe('Odd')
  })
})

describe('buildLineSections employer cost', () => {
  it('puts an employer cost item in the Employer shares section', () => {
    const sections = buildLineSections({ items: [{ id: 1, kind: 'employer_cost', name: 'Benefit premium (employer)', amount: '900.00' }] })
    expect(sections.map((section) => section.title)).toEqual(['Employer shares'])
  })
})

describe('formatRateText and buildLineInfoItems', () => {
  it('keeps the 4 decimals, cuts trailing 00 and rejects bad text', () => {
    expect(formatRateText('1379.3103')).toBe('₱1,379.3103')
    expect(formatRateText('215.5100')).toBe('₱215.51')
    expect(formatRateText('30000.00')).toBe('₱30,000.00')
    expect(formatRateText(null)).toBe('—')
    expect(formatRateText('abc')).toBe('—')
  })

  it('lists the timekeeping figures for a regular line but not an off-cycle one', () => {
    const regular = buildLineInfoItems({
      pay_basis: 'monthly',
      rate: '30000.00',
      daily_rate: '1379.3103',
      hourly_rate: '172.4138',
      factor: '261',
      payroll_run: { type: 'regular' },
      timekeeping: { days_worked: '10', days_absent: '1', paid_leave_days: '0', holidays: '1', late_minutes: 75, undertime_minutes: 0, overtime_minutes: 120, missing_out_days: 0, assumed_days: 0, carried_days: 0 },
    })
    expect(regular.map((item) => item.label)).toEqual([
      'Pay basis', 'Rate', 'Daily rate', 'Hourly rate', 'Pay factor', 'Days worked', 'Absent days', 'Paid leave days', 'Holidays',
      'Late', 'Undertime', 'Overtime', 'Missing out-taps', 'Days assumed', 'Days carried over',
    ])
    expect(regular[0].text).toBe('Monthly')
    expect(regular[2].text).toBe('₱1,379.3103')
    expect(regular.find((item) => item.label === 'Late').text).toBe('1:15')
    const offCycle = buildLineInfoItems({ pay_basis: 'daily', rate: '500.00', payroll_run: { type: 'off_cycle' }, timekeeping: {} })
    expect(offCycle).toHaveLength(5)
    expect(buildLineInfoItems(null)).toEqual([])
  })
})

describe('missing, adjustment and exclusion rows', () => {
  it('builds each list and tolerates missing records', () => {
    expect(buildMissingEmployeeRows({ missing_employees: [{ employee: EMPLOYEE, previous_net_pay: '800.00' }] })).toEqual([
      { key: 'missing-3', employeeName: 'Cruz, Ana', employeeNo: 'E-3', previousText: '₱800.00' },
    ])
    const adjustmentRows = buildAdjustmentRows([
      { id: 7, employee: EMPLOYEE, pay_item_type: { kind: 'earning', name: 'Bonus' }, amount: '500.00', reason: 'Merit', created_by: { name: 'Bo' } },
    ])
    expect(adjustmentRows[0]).toEqual({
      key: 'adjustment-7',
      id: 7,
      employeeName: 'Cruz, Ana',
      typeText: 'Earning · Bonus',
      amountText: '₱500.00',
      reason: 'Merit',
      enteredBy: 'Bo',
    })
    expect(buildExclusionRows([{ id: 4, employee: EMPLOYEE, reason: 'On leave', created_by: { name: 'Bo' } }])[0]).toEqual({
      key: 'exclusion-4',
      id: 4,
      employeeName: 'Cruz, Ana',
      reason: 'On leave',
      enteredBy: 'Bo',
    })
    expect(buildMissingEmployeeRows(null)).toEqual([])
    expect(buildAdjustmentRows(null)).toEqual([])
    expect(buildExclusionRows(null)).toEqual([])
    expect(PAYROLL_ADJUSTMENT_COLUMNS).toHaveLength(5)
    expect(PAYROLL_EXCLUSION_COLUMNS).toHaveLength(3)
  })
})
