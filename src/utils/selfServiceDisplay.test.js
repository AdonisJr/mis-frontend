import { describe, it, expect } from 'vitest'
import {
  NO_RECORD_TEXT,
  OWN_CORRECTION_COLUMNS,
  OWN_DTR_COLUMNS,
  OWN_LEAVE_BALANCE_COLUMNS,
  OWN_LEAVE_REQUEST_COLUMNS,
  OWN_OVERTIME_COLUMNS,
  buildMaskedIdRows,
  buildOwnDtrParams,
  buildOwnDtrRows,
  buildOwnLeaveRequestRows,
  buildOwnLeaveTypeOptions,
  buildProfileEmploymentRows,
} from '@/utils/selfServiceDisplay.js'

describe('own columns', () => {
  it('lack the employee column', () => {
    for (const columns of [OWN_LEAVE_BALANCE_COLUMNS, OWN_LEAVE_REQUEST_COLUMNS, OWN_CORRECTION_COLUMNS, OWN_OVERTIME_COLUMNS]) {
      expect(columns.some((column) => column.key === 'employee')).toBe(false)
      expect(columns.length).toBeGreaterThan(2)
    }
    expect(OWN_DTR_COLUMNS.map((column) => column.key)).toEqual(['date', 'record'])
    expect(NO_RECORD_TEXT).toBe('No HR record is linked to your login. Ask HR to link one.')
  })
})

describe('profile rows', () => {
  it('drops the two separation rows from employment', () => {
    const labels = buildProfileEmploymentRows({ employment_status: 'active' }).map((row) => row.label)
    expect(labels).toContain('Hire date')
    expect(labels).not.toContain('Separation date')
    expect(labels).not.toContain('Separation reason')
  })

  it('shows masked IDs as sent and a dash for null', () => {
    expect(buildMaskedIdRows({ tin: '•••-•••-789', sss_no: null })).toEqual([
      { label: 'TIN', value: '•••-•••-789' },
      { label: 'SSS no.', value: '—' },
      { label: 'PhilHealth no.', value: '—' },
      { label: 'Pag-IBIG MID', value: '—' },
    ])
  })
})

describe('leave', () => {
  it('builds options from every type the server sent', () => {
    const typeOptions = buildOwnLeaveTypeOptions([
      { id: 1, code: 'VL', name: 'Vacation', is_paid: true, requires_confirmation: false },
    ])
    expect(typeOptions).toHaveLength(1)
    expect(typeOptions[0].value).toBe('1')
    expect(typeOptions[0].requiresConfirmation).toBe(false)
    expect(buildOwnLeaveTypeOptions(null)).toEqual([])
  })

  it('adds canCancel and the raw request to each row', () => {
    const requests = [
      { id: 1, status: 'pending', can_cancel: true, leave_type: { code: 'VL', name: 'Vacation' }, start_date: '2027-01-04', end_date: '2027-01-04', days: '1.00' },
      { id: 2, status: 'approved', can_cancel: false, leave_type: { code: 'VL', name: 'Vacation' }, start_date: '2027-01-05', end_date: '2027-01-05', days: '1.00' },
    ]
    const ownRows = buildOwnLeaveRequestRows(requests)
    expect(ownRows.map((row) => row.canCancel)).toEqual([true, false])
    expect(ownRows[0].request).toBe(requests[0])
    expect(buildOwnLeaveRequestRows(undefined)).toEqual([])
  })
})

describe('DTR', () => {
  it('builds the whole calendar month', () => {
    expect(buildOwnDtrParams('2027-01')).toEqual({ date_from: '2027-01-01', date_to: '2027-01-31' })
    expect(buildOwnDtrParams('2027-02')).toEqual({ date_from: '2027-02-01', date_to: '2027-02-28' })
    expect(buildOwnDtrParams('2028-02')).toEqual({ date_from: '2028-02-01', date_to: '2028-02-29' })
    expect(buildOwnDtrParams('2026-12')).toEqual({ date_from: '2026-12-01', date_to: '2026-12-31' })
    expect(buildOwnDtrParams('bad')).toBeNull()
  })

  it('builds one row per date in order and a null cell for a missing record', () => {
    const dtrRows = buildOwnDtrRows({
      dates: ['2027-01-02', '2027-01-01'],
      records: [{ date: '2027-01-01', status: 'present', first_in: null, last_out: null }],
    })
    expect(dtrRows.map((row) => row.key)).toEqual(['dtr-2027-01-02', 'dtr-2027-01-01'])
    expect(dtrRows[0].cell).toBeNull()
    expect(dtrRows[1].cell).not.toBeNull()
    expect(buildOwnDtrRows(null)).toEqual([])
  })
})
