import { describe, it, expect } from 'vitest'
import {
  LEAVE_REQUEST_COLUMNS,
  buildDayCountText,
  buildLeaveDecisionMessage,
  buildLeaveEmployeeOptions,
  buildLeaveEventRows,
  buildLeaveRequestRows,
} from '@/utils/leaveRequestDisplay.js'

const EMPLOYEE = { id: 3, employee_no: 'E-3', last_name: 'Cruz', first_name: 'Ana' }
const LEAVE_REQUEST = {
  id: 9,
  employee: EMPLOYEE,
  leave_type: { id: 2, code: 'SIL', name: 'Service incentive leave' },
  start_date: '2031-03-03',
  end_date: '2031-03-05',
  half_day_portion: null,
  days: '3.00',
  reason: 'Family',
  status: 'pending',
  requested_by: { id: 1, name: 'Hr User' },
}

describe('leaveRequestDisplay', () => {
  it('lists the columns', () => {
    expect(LEAVE_REQUEST_COLUMNS.map((column) => column.key)).toEqual(['employee', 'type', 'dates', 'days', 'requested_by', 'status'])
  })

  it('builds rows', () => {
    const [requestRow] = buildLeaveRequestRows([LEAVE_REQUEST])
    expect(requestRow).toMatchObject({
      id: 9,
      employee: 'Cruz, Ana',
      employeeNo: 'E-3',
      type: 'SIL · Service incentive leave',
      dates: 'Mar 3, 2031 – Mar 5, 2031',
      days: '3 days',
      requested_by: 'Hr User',
    })
    expect(requestRow.statusChip.label).toBe('Pending')
    expect(buildLeaveRequestRows(null)).toEqual([])
  })

  it('builds history rows with payload texts', () => {
    const eventRows = buildLeaveEventRows({
      events: [
        { id: 1, action: 'create', actor: { name: 'Hr' }, created_at: '2031-03-01T01:00:00Z', payload: { days: '3.00', days_by_year: { 2031: '3.00' } } },
        { id: 2, action: 'cancel', actor: { name: 'Hr' }, created_at: '2031-03-02T01:00:00Z', payload: { credited: { 2031: '2.00' } } },
        { id: 3, action: 'reject', actor: null, created_at: '2031-03-02T01:00:00Z', payload: {} },
      ],
    })
    expect(eventRows.map((eventRow) => eventRow.actionText)).toEqual(['Entered', 'Cancelled', 'Rejected'])
    expect(eventRows[0].payloadText).toBe('3 days')
    expect(eventRows[1].payloadText).toBe('Returned 2 days (2031)')
    expect(eventRows[2].payloadText).toBe('')
    expect(eventRows[2].actorName).toBe('—')
  })

  it('writes the decision messages', () => {
    expect(buildLeaveDecisionMessage(LEAVE_REQUEST, 'approve')).toBe(
      'Approve the Service incentive leave leave for Cruz, Ana (Mar 3, 2031 – Mar 5, 2031)?',
    )
    expect(buildLeaveDecisionMessage(LEAVE_REQUEST, 'reject')).toMatch(/^Reject the/)
    expect(buildLeaveDecisionMessage(LEAVE_REQUEST, 'cancel')).toMatch(/^Cancel the/)
  })

  it('writes the day count line', () => {
    expect(buildDayCountText(null, null)).toBe('')
    expect(buildDayCountText({ days: '0.00', days_by_year: {} }, null)).toBe('This range has no working days.')
    expect(buildDayCountText({ days: '1.00', days_by_year: { 2031: '1.00' } }, null)).toBe('Counts 1 day.')
    expect(buildDayCountText({ days: '3.00', days_by_year: { 2030: '2.00', 2031: '1.00' } }, null)).toBe(
      'Counts 3 days (2030: 2 days · 2031: 1 day).',
    )
    expect(buildDayCountText({ days: '5.00', days_by_year: {} }, { maxDaysPerRequest: '105.00' })).toBe(
      'Counts 5 days. Limit: 105 days per request.',
    )
    expect(buildDayCountText({ days: '106.00', days_by_year: {} }, { maxDaysPerRequest: '105.00' })).toBe(
      'This leave type allows at most 105.00 day(s) per request.',
    )
  })

  it('labels separated employees and drops nobody', () => {
    const employeeOptions = buildLeaveEmployeeOptions([
      EMPLOYEE,
      { id: 4, employee_no: 'E-4', last_name: 'Reyes', first_name: 'Ben', employment_status: 'separated' },
    ])
    expect(employeeOptions).toEqual([
      { value: '3', label: 'E-3 — Cruz, Ana' },
      { value: '4', label: 'E-4 — Reyes, Ben (separated)' },
    ])
  })
})
