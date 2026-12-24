import { describe, it, expect } from 'vitest'
import {
  APPROVAL_COLUMNS,
  APPROVAL_LIST_KEYS,
  APPROVAL_TABS,
  buildApprovalDecisionMessage,
  buildApprovalRows,
} from '@/utils/approvalDisplay.js'

const EMPLOYEE = { id: 5, employee_no: 'E-005', last_name: 'Cruz', first_name: 'Ana' }

describe('approvalDisplay', () => {
  it('lists three tabs, list keys and columns', () => {
    expect(APPROVAL_TABS.map((tab) => tab.value)).toEqual(['leave', 'correction', 'overtime'])
    expect(APPROVAL_LIST_KEYS).toEqual({ leave: 'leave_requests', correction: 'time_corrections', overtime: 'overtime_requests' })
    expect(Object.keys(APPROVAL_COLUMNS)).toEqual(['leave', 'correction', 'overtime'])
  })

  it('decides leave rows only when pending and can_decide', () => {
    const leaveResponse = {
      leave_requests: [
        { id: 1, status: 'pending', can_decide: true, employee: EMPLOYEE, leave_type: { code: 'VL', name: 'Vacation' } },
        { id: 2, status: 'approved', can_decide: true, employee: EMPLOYEE, leave_type: { code: 'VL', name: 'Vacation' } },
        { id: 3, status: 'pending', can_decide: false, employee: EMPLOYEE, leave_type: { code: 'VL', name: 'Vacation' } },
      ],
    }
    expect(buildApprovalRows('leave', leaveResponse).map((row) => row.canDecide)).toEqual([true, false, false])
  })

  it('builds correction and overtime rows with the raw request', () => {
    const correctionRows = buildApprovalRows('correction', {
      time_corrections: [{ id: 4, status: 'pending', can_decide: true, employee: EMPLOYEE, date: '2027-01-04', time_in: '07:30' }],
    })
    expect(correctionRows[0]).toMatchObject({ canDecide: true, kind: 'correction' })
    expect(correctionRows[0].request.id).toBe(4)
    const overtimeRows = buildApprovalRows('overtime', {
      overtime_requests: [{ id: 6, status: 'pending', can_decide: true, employee: EMPLOYEE, date: '2027-01-04', hours: '2.00' }],
    })
    expect(overtimeRows[0].hours).toBe('2.00 h')
  })

  it('returns no rows for a missing list', () => {
    expect(buildApprovalRows('leave', {})).toEqual([])
    expect(buildApprovalRows('overtime', null)).toEqual([])
  })

  it('words the decision message per kind', () => {
    const leaveRow = buildApprovalRows('leave', {
      leave_requests: [{ id: 1, status: 'pending', can_decide: true, employee: EMPLOYEE, leave_type: { code: 'VL', name: 'Vacation' }, start_date: '2027-01-04', end_date: '2027-01-04' }],
    })[0]
    expect(buildApprovalDecisionMessage(leaveRow, 'approve')).toContain('Approve the Vacation leave for Cruz, Ana')
    const overtimeRow = buildApprovalRows('overtime', {
      overtime_requests: [{ id: 6, status: 'pending', can_decide: true, employee: EMPLOYEE, date: '2027-01-04', hours: '2.00' }],
    })[0]
    expect(buildApprovalDecisionMessage(overtimeRow, 'reject')).toContain('Reject the overtime request for Cruz, Ana')
  })
})
