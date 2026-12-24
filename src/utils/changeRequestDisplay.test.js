import { describe, it, expect } from 'vitest'
import {
  CHANGE_REQUEST_COLUMNS,
  CHANGE_REQUEST_FIELD_LABELS,
  CHANGE_REQUEST_STATUS_OPTIONS,
  OWN_CHANGE_REQUEST_COLUMNS,
  buildChangeDecisionMessage,
  buildChangeRequestEventRows,
  buildChangeRequestRows,
  buildChangeValueRows,
  getChangeRequestStatusChip,
} from '@/utils/changeRequestDisplay.js'

const EMPLOYEE = { id: 5, employee_no: 'E-005', last_name: 'Cruz', first_name: 'Ana' }
const CHANGE_REQUEST = {
  id: 9,
  employee: EMPLOYEE,
  requested_values: { contact: '0917', address: null },
  current_values: { contact: '0900', address: 'Old street' },
  status: 'pending',
  created_at: '2027-01-04T01:00:00Z',
  decided_at: null,
  cancelled_at: null,
  can_decide: true,
  can_cancel: false,
}

describe('labels, chips and columns', () => {
  it('uses the personal-data words and four statuses', () => {
    expect(CHANGE_REQUEST_FIELD_LABELS.emergency_contact_name).toBe('Emergency contact')
    expect(CHANGE_REQUEST_STATUS_OPTIONS.map((statusOption) => statusOption.value)).toEqual([
      'pending',
      'approved',
      'rejected',
      'cancelled',
    ])
  })

  it('colors each status and falls back to a neutral dash', () => {
    expect(getChangeRequestStatusChip('pending').colorClass).toContain('warning')
    expect(getChangeRequestStatusChip('approved').colorClass).toContain('success')
    expect(getChangeRequestStatusChip('rejected').colorClass).toContain('danger')
    expect(getChangeRequestStatusChip('cancelled').colorClass).toContain('neutral')
    expect(getChangeRequestStatusChip('nope')).toEqual({ label: '—', colorClass: 'bg-neutral-soft text-neutral' })
  })

  it('lists the HR and own columns', () => {
    expect(CHANGE_REQUEST_COLUMNS.map((column) => column.key)).toEqual(['employee', 'fields', 'filed', 'status'])
    expect(OWN_CHANGE_REQUEST_COLUMNS.map((column) => column.key)).toEqual(['filed', 'requested', 'status', 'decided'])
  })
})

describe('rows', () => {
  it('builds rows with fields in catalog order, requested text, times and flags', () => {
    const [changeRow] = buildChangeRequestRows([CHANGE_REQUEST])
    expect(changeRow.fields).toBe('Address, Contact')
    expect(changeRow.requested).toBe('Address: — · Contact: 0917')
    expect(changeRow.employee).toContain('Cruz')
    expect(changeRow.filed).not.toBe('—')
    expect(changeRow.decided).toBe('—')
    expect(changeRow.canDecide).toBe(true)
    expect(changeRow.canCancel).toBe(false)
    expect(buildChangeRequestRows(null)).toEqual([])
  })

  it('shows the cancelled time as decided', () => {
    const [changeRow] = buildChangeRequestRows([{ ...CHANGE_REQUEST, status: 'cancelled', cancelled_at: '2027-01-05T01:00:00Z' }])
    expect(changeRow.decided).not.toBe('—')
  })

  it('builds current versus requested value rows', () => {
    expect(buildChangeValueRows(CHANGE_REQUEST)).toEqual([
      { key: 'address', label: 'Address', currentText: 'Old street', requestedText: '—' },
      { key: 'contact', label: 'Contact', currentText: '0900', requestedText: '0917' },
    ])
  })

  it('builds event rows with the cancel label and the field payload', () => {
    const eventRows = buildChangeRequestEventRows({
      events: [
        { id: 1, action: 'create', actor: { name: 'Ana' }, created_at: '2027-01-04T01:00:00Z', payload: { fields: ['contact', 'address'] } },
        { id: 2, action: 'cancel', actor: { name: 'Ana' }, created_at: '2027-01-05T01:00:00Z', payload: { fields: [] } },
        { id: 3, action: 'weird', actor: null, created_at: null, payload: null },
      ],
    })
    expect(eventRows.map((eventRow) => eventRow.actionText)).toEqual(['Filed', 'Cancelled', '—'])
    expect(eventRows[0].payloadText).toBe('Contact, Address')
    expect(buildChangeRequestEventRows({})).toEqual([])
  })

  it('builds decision and cancel messages', () => {
    expect(buildChangeDecisionMessage(CHANGE_REQUEST, 'approve')).toBe('Approve the change request of Cruz, Ana (Address, Contact)?')
    expect(buildChangeDecisionMessage(CHANGE_REQUEST, 'reject')).toContain('Reject the change request of')
    expect(buildChangeDecisionMessage(CHANGE_REQUEST, 'cancel')).toBe('Cancel your change request (Address, Contact)?')
  })
})
