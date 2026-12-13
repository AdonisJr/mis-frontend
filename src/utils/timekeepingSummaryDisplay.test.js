import { describe, it, expect } from 'vitest'
import {
  SUMMARY_COLUMNS,
  SUMMARY_CSV_COLUMNS,
  buildSummaryCsv,
  buildSummaryCsvFileName,
  buildSummaryRows,
} from '@/utils/timekeepingSummaryDisplay.js'

function buildSummaryRow(overrides) {
  return {
    employee: { id: 5, employee_no: 'E-1', last_name: 'Cruz', first_name: 'Ana', department: { id: 1, name: 'Math' } },
    days_worked: '10',
    absences: 1,
    rest_days: 4,
    holidays: 0,
    on_leave_days: 0,
    late_minutes: '16',
    undertime_minutes: 30,
    overtime_minutes: { regular: 60, rest_day: 0, holiday: 90 },
    missing_out_days: 2,
    is_locked: false,
    ...overrides,
  }
}

describe('timekeepingSummaryDisplay', () => {
  it('lists the table columns', () => {
    expect(SUMMARY_COLUMNS.map((column) => column.key)).toEqual([
      'employee', 'department', 'days_worked', 'absences', 'rest_days', 'holidays', 'on_leave_days',
      'late', 'undertime', 'ot_regular', 'ot_rest_day', 'ot_holiday', 'missing_out_days', 'status',
    ])
  })

  it('builds rows with h:mm minutes, OT per type and a Locked chip', () => {
    const [openRow, lockedRow] = buildSummaryRows({ rows: [buildSummaryRow(), buildSummaryRow({ is_locked: true })] })
    expect(openRow).toMatchObject({
      employee: 'Cruz, Ana',
      department: 'Math',
      days_worked: 10,
      late: '0:16',
      undertime: '0:30',
      ot_regular: '1:00',
      ot_rest_day: '0:00',
      ot_holiday: '1:30',
    })
    expect(openRow.statusChip.label).toBe('Open')
    expect(lockedRow.statusChip.label).toBe('Locked')
    expect(buildSummaryRows(null)).toEqual([])
  })

  it('builds the CSV header and a row with raw integer minutes', () => {
    const csvLines = buildSummaryCsv({ rows: [buildSummaryRow()] }).split('\r\n')
    expect(csvLines[0]).toBe(SUMMARY_CSV_COLUMNS.map((column) => column.label).join(','))
    expect(csvLines[1]).toBe('E-1,"Cruz, Ana",Math,10,1,4,0,0,16,30,60,0,90,2')
  })

  it('keeps a fractional on_leave_days in rows and CSV and floors a negative at 0', () => {
    const summaryResponse = {
      rows: [
        buildSummaryRow({ on_leave_days: 1.5 }),
        buildSummaryRow({ on_leave_days: '2' }),
        buildSummaryRow({ on_leave_days: -1 }),
      ],
    }
    expect(buildSummaryRows(summaryResponse).map((summaryRow) => summaryRow.on_leave_days)).toEqual([1.5, 2, 0])
    const csvLines = buildSummaryCsv(summaryResponse).split('\r\n')
    expect(csvLines[1]).toBe('E-1,"Cruz, Ana",Math,10,1,4,0,1.5,16,30,60,0,90,2')
    expect(csvLines[2]).toBe('E-1,"Cruz, Ana",Math,10,1,4,0,2,16,30,60,0,90,2')
    expect(csvLines[3]).toBe('E-1,"Cruz, Ana",Math,10,1,4,0,0,16,30,60,0,90,2')
  })

  it('guards a CSV cell that starts with a formula character', () => {
    const summaryRow = buildSummaryRow({ employee: { id: 6, employee_no: 'E-2', last_name: '=SUM(A1)', first_name: '' } })
    expect(buildSummaryCsv({ rows: [summaryRow] })).toContain("'=SUM(A1)")
  })

  it('names the CSV file after the period', () => {
    expect(buildSummaryCsvFileName({ start_date: '2030-09-01', end_date: '2030-09-15' })).toBe(
      'timekeeping-summary-2030-09-01_2030-09-15.csv',
    )
  })
})
