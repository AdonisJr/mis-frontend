import { describe, it, expect } from 'vitest'
import {
  DAILY_RECORD_STATUS_CHIPS,
  buildDailyRecordFlagChips,
  buildDtrCell,
  buildDtrColumns,
  buildDtrRows,
  buildPaySchedulePickerOptions,
  buildPeriodOptions,
  findPeriodOn,
  formatDtrDateLabel,
  formatMinutes,
  getDailyRecordStatusChip,
  isLockedPeriod,
} from '@/utils/dtrDisplay.js'

const PERIODS = [
  { id: 1, start_date: '2030-09-01', end_date: '2030-09-15', status: 'open' },
  { id: 2, start_date: '2030-09-16', end_date: '2030-09-30', status: 'open' },
]

describe('formatMinutes', () => {
  it('formats whole minutes as h:mm and refuses bad values', () => {
    expect(formatMinutes(0)).toBe('0:00')
    expect(formatMinutes(16)).toBe('0:16')
    expect(formatMinutes(90)).toBe('1:30')
    expect(formatMinutes(600)).toBe('10:00')
    expect(formatMinutes('45')).toBe('0:45')
    expect(formatMinutes(-1)).toBe('—')
    expect(formatMinutes(null)).toBe('—')
    expect(formatMinutes('abc')).toBe('—')
  })
})

describe('status and flag chips', () => {
  it('mirrors the five record statuses and falls back for an unknown one', () => {
    expect(Object.keys(DAILY_RECORD_STATUS_CHIPS)).toEqual(['present', 'absent', 'on_leave', 'holiday', 'rest_day'])
    expect(getDailyRecordStatusChip('present')).toMatchObject({ label: 'Present', colorClass: 'bg-success-soft text-success' })
    expect(getDailyRecordStatusChip('absent').colorClass).toBe('bg-danger-soft text-danger')
    expect(getDailyRecordStatusChip('on_leave').label).toBe('On leave')
    expect(getDailyRecordStatusChip('holiday').label).toBe('Holiday')
    expect(getDailyRecordStatusChip('rest_day').label).toBe('Rest day')
    expect(getDailyRecordStatusChip('x').label).toBe('—')
  })

  it('lists every flag chip in order when all are on', () => {
    const record = {
      late_minutes: '16',
      undertime_minutes: 30,
      overtime_minutes: 60,
      is_missing_out: true,
      is_early_in: true,
      is_cross_midnight: true,
      is_corrected: true,
      is_locked: true,
    }
    expect(buildDailyRecordFlagChips(record).map((chip) => chip.label)).toEqual([
      'Late 0:16',
      'Undertime 0:30',
      'OT 1:00',
      'No out-tap',
      'Early in',
      'Cross-midnight',
      'Corrected',
      'Locked',
    ])
  })

  it('omits zero minutes and false flags', () => {
    const record = { late_minutes: 0, undertime_minutes: 0, overtime_minutes: 0, is_missing_out: false }
    expect(buildDailyRecordFlagChips(record)).toEqual([])
    expect(buildDailyRecordFlagChips(null)).toEqual([])
  })

  it('shows OT only when the overtime minutes are above zero', () => {
    expect(buildDailyRecordFlagChips({ overtime_minutes: 1 }).map((chip) => chip.label)).toEqual(['OT 0:01'])
    expect(buildDailyRecordFlagChips({ overtime_minutes: 0 })).toEqual([])
  })
})

describe('columns, cells and rows', () => {
  it('labels a date and refuses a bad one', () => {
    expect(formatDtrDateLabel('2030-09-02')).toBe('Mon, Sep 2')
    expect(formatDtrDateLabel('nope')).toBe('—')
  })

  it('builds the employee column then one per date', () => {
    expect(buildDtrColumns(['2030-09-02', '2030-09-03'])).toEqual([
      { key: 'employee', label: 'Employee' },
      { key: '2030-09-02', label: 'Mon, Sep 2' },
      { key: '2030-09-03', label: 'Tue, Sep 3' },
    ])
    expect(buildDtrColumns(null)).toEqual([{ key: 'employee', label: 'Employee' }])
  })

  it('builds a cell for a present record, a missing out-tap and an absent day', () => {
    const present = buildDtrCell({ status: 'present', first_in: '07:46:00', last_out: '16:35:00' })
    expect(present.timeText).toBe('7:46 AM – 4:35 PM')
    const missingOut = buildDtrCell({ status: 'present', first_in: '07:46:00', last_out: null })
    expect(missingOut.timeText).toBe('7:46 AM – —')
    const absent = buildDtrCell({ status: 'absent', first_in: null, last_out: null })
    expect(absent.timeText).toBe('—')
    expect(absent.statusChip.label).toBe('Absent')
    expect(buildDtrCell(null)).toBeNull()
  })

  it('keys the cells by date and leaves a missing date null', () => {
    const response = {
      dates: ['2030-09-02', '2030-09-03'],
      employees: [
        {
          employee: { id: 5, employee_no: 'E-1', last_name: 'Cruz', first_name: 'Ana', department: { id: 1, name: 'Math' } },
          records: [{ date: '2030-09-02', status: 'present', first_in: '07:30:00', last_out: '16:30:00' }],
        },
      ],
    }
    const [row] = buildDtrRows(response)
    expect(row).toMatchObject({ key: 'employee-5', employeeText: 'Cruz, Ana', employeeNo: 'E-1', departmentText: 'Math' })
    expect(row.cells['2030-09-02'].statusChip.label).toBe('Present')
    expect(row.cells['2030-09-03']).toBeUndefined()
    expect(buildDtrRows({ employees: 'x' })).toEqual([])
  })
})

describe('periods', () => {
  it('builds period options with string values', () => {
    expect(buildPeriodOptions(PERIODS)[0]).toEqual({ value: '1', label: 'Sep 1, 2030 – Sep 15, 2030 · Open' })
    expect(buildPeriodOptions(null)).toEqual([])
  })

  it('labels an inactive pay schedule in the picker', () => {
    const options = buildPaySchedulePickerOptions([{ id: 1, name: 'Semi', is_active: true }, { id: 2, name: 'Old', is_active: false }])
    expect(options).toEqual([{ value: '1', label: 'Semi' }, { value: '2', label: 'Old (inactive)' }])
    expect(buildPaySchedulePickerOptions(null)).toEqual([])
  })

  it('finds the period covering a day, both edges inclusive', () => {
    expect(findPeriodOn(PERIODS, '2030-09-01').id).toBe(1)
    expect(findPeriodOn(PERIODS, '2030-09-15').id).toBe(1)
    expect(findPeriodOn(PERIODS, '2030-09-16').id).toBe(2)
  })

  it('falls back to the last started period, then the first, then null', () => {
    const gapped = [PERIODS[0], { id: 3, start_date: '2030-10-01', end_date: '2030-10-15', status: 'open' }]
    expect(findPeriodOn(gapped, '2030-09-20').id).toBe(1)
    expect(findPeriodOn(PERIODS, '2030-08-01').id).toBe(1)
    expect(findPeriodOn([], '2030-09-01')).toBeNull()
  })

  it('locks every period that is not open', () => {
    expect(isLockedPeriod({ status: 'open' })).toBe(false)
    expect(isLockedPeriod({ status: 'in_payroll' })).toBe(true)
    expect(isLockedPeriod({ status: 'paid' })).toBe(true)
    expect(isLockedPeriod(null)).toBe(false)
  })
})
