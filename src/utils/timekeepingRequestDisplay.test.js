import { describe, it, expect } from 'vitest'
import {
  buildCorrectionRows,
  buildDecisionMessage,
  buildOvertimeRows,
  buildRequestEventRows,
  canDecideRequest,
  formatManilaTimestamp,
  getRequestStatusChip,
} from '@/utils/timekeepingRequestDisplay.js'

const EMPLOYEE = { id: 5, employee_no: 'E-1', last_name: 'Cruz', first_name: 'Ana' }

describe('timekeepingRequestDisplay', () => {
  it('maps the statuses to chips and falls back for an unknown one', () => {
    expect(getRequestStatusChip('pending').colorClass).toBe('bg-warning-soft text-warning')
    expect(getRequestStatusChip('approved').colorClass).toBe('bg-success-soft text-success')
    expect(getRequestStatusChip('rejected').colorClass).toBe('bg-danger-soft text-danger')
    expect(getRequestStatusChip('x').label).toBe('—')
  })

  it('builds correction rows with times and a missing decider', () => {
    const [row] = buildCorrectionRows([
      {
        id: 4,
        employee: EMPLOYEE,
        date: '2030-09-10',
        time_in: '07:30',
        time_out: null,
        reason: 'Forgot',
        status: 'pending',
        requested_by: { name: 'Hr User' },
      },
    ])
    expect(row).toMatchObject({ employee: 'Cruz, Ana', date: 'Sep 10, 2030', times: 'In 7:30 AM · Out —', requested_by: 'Hr User' })
    expect(row.statusChip.label).toBe('Pending')
    expect(buildCorrectionRows(null)).toEqual([])
  })

  it('builds overtime rows with hours', () => {
    const [row] = buildOvertimeRows([{ id: 6, employee: EMPLOYEE, date: '2030-09-10', hours: '1.5', reason: 'x', status: 'approved' }])
    expect(row.hours).toBe('1.50 h')
  })

  it('lets only a pending request with can_decide be decided', () => {
    expect(canDecideRequest({ status: 'pending', can_decide: true })).toBe(true)
    expect(canDecideRequest({ status: 'approved', can_decide: true })).toBe(false)
    expect(canDecideRequest({ status: 'pending', can_decide: false })).toBe(false)
  })

  it('builds event rows for entry, decision and overtime', () => {
    const rows = buildRequestEventRows({
      events: [
        { id: 1, action: 'create', actor: { name: 'Hr' }, created_at: '2030-09-20T12:05:00Z', payload: { time_in: '07:30', time_out: null } },
        {
          id: 2,
          action: 'approve',
          actor: { name: 'Admin' },
          created_at: '2030-09-20T12:05:00Z',
          payload: { before: null, after: { time_in: '07:30', time_out: '16:30' } },
        },
        {
          id: 3,
          action: 'approve',
          actor: { name: 'Admin' },
          created_at: '2030-09-20T12:05:00Z',
          payload: { before: { first_in: '07:46:00', last_out: null }, after: { time_in: '07:30', time_out: null } },
        },
        { id: 4, action: 'create', actor: { name: 'Hr' }, created_at: '2030-09-20T12:05:00Z', payload: { hours: '1.50' } },
      ],
    })
    expect(rows.map((row) => row.actionText)).toEqual(['Entered', 'Approved', 'Approved', 'Entered'])
    expect(rows[0].payloadText).toBe('In 7:30 AM · Out —')
    expect(rows[1].payloadText).toBe('Before — · After 7:30 AM – 4:30 PM')
    expect(rows[2].payloadText).toBe('Before 7:46 AM – — · After 7:30 AM – —')
    expect(rows[3].payloadText).toBe('1.50 h')
    expect(rows[0].timeText).toBe('Sep 20, 2030 8:05 PM')
  })

  it('formats a timestamp in Manila time across midnight', () => {
    expect(formatManilaTimestamp('2030-09-20T12:05:00Z')).toBe('Sep 20, 2030 8:05 PM')
    expect(formatManilaTimestamp('2030-09-20T16:30:00Z')).toBe('Sep 21, 2030 12:30 AM')
    expect(formatManilaTimestamp(null)).toBe('—')
  })

  it('builds the decision messages', () => {
    const correction = { employee: EMPLOYEE, date: '2030-09-10' }
    expect(buildDecisionMessage(correction, 'approve')).toBe('Approve the correction for Cruz, Ana on Sep 10, 2030?')
    expect(buildDecisionMessage({ ...correction, hours: '1.50' }, 'reject')).toBe(
      'Reject the overtime request for Cruz, Ana on Sep 10, 2030?',
    )
  })
})
