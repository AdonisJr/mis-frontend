import { describe, it, expect } from 'vitest'
import {
  CEILING_COLUMNS,
  CEILING_KEY_OPTIONS,
  THIRTEENTH_MONTH_COLUMNS,
  buildCeilingRows,
  buildThirteenthMonthPickerOptions,
  buildThirteenthMonthParams,
  buildThirteenthMonthRows,
  buildThirteenthMonthSummaryItems,
  getEligibilityChip,
} from '@/utils/thirteenthMonthDisplay.js'

function buildEmployeeRow(employeeId, overrides) {
  return {
    employee: { id: employeeId, employee_no: `E-${employeeId}`, last_name: 'Reyes', first_name: 'Ana', department: 'Math' },
    hire_date: '2020-06-01',
    is_eligible: true,
    basic_pay: '120000.00',
    basic_deductions: '2000.00',
    thirteenth_month_basic: '118000.00',
    entitlement: '9833.33',
    paid_to_date: '0.00',
    exempt_paid_to_date: '0.00',
    due: '9833.33',
    exempt: '9833.33',
    taxable: '0.00',
    ...overrides,
  }
}

describe('thirteenthMonthDisplay', () => {
  it('has a column for every figure and one ceiling key mirror', () => {
    expect(THIRTEENTH_MONTH_COLUMNS.map((column) => column.key)).toContain('thirteenth_month_basic')
    expect(THIRTEENTH_MONTH_COLUMNS).toHaveLength(11)
    expect(CEILING_COLUMNS).toHaveLength(5)
    expect(CEILING_KEY_OPTIONS).toEqual([{ value: 'thirteenth_month_and_other_benefits', label: '13th month and other benefits' }])
  })

  it('words the eligibility chip', () => {
    expect(getEligibilityChip(true).label).toBe('Eligible')
    expect(getEligibilityChip(false).label).toBe('Under 1 month')
  })

  it('builds rows with the employee text, dates and peso amounts', () => {
    const [firstRow, dashRow] = buildThirteenthMonthRows([buildEmployeeRow(3), buildEmployeeRow(4, { hire_date: null, is_eligible: false })])
    expect(firstRow).toMatchObject({
      key: 'employee-3',
      employeeText: 'E-3 · Reyes, Ana',
      hireDateText: 'Jun 1, 2020',
      basicPayText: '₱120,000.00',
      dueText: '₱9,833.33',
    })
    expect(firstRow.eligibilityChip.label).toBe('Eligible')
    expect(dashRow.hireDateText).toBe('—')
    expect(buildThirteenthMonthRows(null)).toEqual([])
  })

  it('builds the summary with Full when there is no percent', () => {
    const header = { year: 2026, eligibility_date: '2026-11-24', ceiling: '90000.00', percent: null }
    expect(buildThirteenthMonthSummaryItems(header).map((item) => item.text)).toEqual(['2026', 'Nov 24, 2026', '₱90,000.00', 'Full'])
    expect(buildThirteenthMonthSummaryItems({ ...header, percent: 50 })[3].text).toBe('50%')
    expect(buildThirteenthMonthSummaryItems(null)).toEqual([])
  })

  it('builds the params with the page, a valid year, a valid percent and a search', () => {
    expect(buildThirteenthMonthParams({ year: '2026', percent: '', search: '', page: 1 })).toEqual({ page: 1, year: 2026 })
    expect(buildThirteenthMonthParams({ year: '2026', percent: '50', search: ' ana ', page: 3 })).toEqual({
      page: 3,
      year: 2026,
      percent: 50,
      search: 'ana',
    })
    expect(buildThirteenthMonthParams({ year: '1999', percent: '100', search: '', page: 0 })).toEqual({ page: 1 })
  })

  it('builds ceiling rows with an In force chip only for the one in force', () => {
    const ceilingRows = buildCeilingRows([
      { id: 2, key: 'thirteenth_month_and_other_benefits', amount: '95000.00', effective_from: '2027-01-01', is_in_force: false, created_by: { id: 1, name: 'Admin' } },
      { id: 1, key: 'thirteenth_month_and_other_benefits', amount: '90000.00', effective_from: '2018-01-01', is_in_force: true, created_by: null },
    ])
    expect(ceilingRows[0]).toMatchObject({ keyText: '13th month and other benefits', amountText: '₱95,000.00', statusChip: null, createdByName: 'Admin' })
    expect(ceilingRows[1].statusChip.label).toBe('In force')
    expect(ceilingRows[1].createdByName).toBe('—')
  })

  it('leaves a non-active employee out of the picker', () => {
    const pickerOptions = buildThirteenthMonthPickerOptions([buildEmployeeRow(1), buildEmployeeRow(4)], new Set([1]))
    expect(pickerOptions.map((option) => option.value)).toEqual(['1'])
    expect(buildThirteenthMonthPickerOptions([buildEmployeeRow(1)], null)).toEqual([])
  })

  it('words the reason for an ineligible or nothing-due employee in the picker', () => {
    const employeeRows = [
      buildEmployeeRow(1),
      buildEmployeeRow(2, { is_eligible: false }),
      buildEmployeeRow(3, { due: '0.00' }),
      buildEmployeeRow(4),
    ]
    const pickerOptions = buildThirteenthMonthPickerOptions(employeeRows, new Set([1, 2, 3]))
    expect(pickerOptions[0]).toMatchObject({ isUsable: true, reasonText: '', label: 'E-1 · Reyes, Ana' })
    expect(pickerOptions[1]).toMatchObject({ isUsable: false, label: 'E-2 · Reyes, Ana — under 1 month of service' })
    expect(pickerOptions[2]).toMatchObject({ isUsable: false, label: 'E-3 · Reyes, Ana — nothing due' })
  })
})
