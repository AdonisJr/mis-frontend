import { describe, it, expect } from 'vitest'
import {
  buildChecklistItemRows,
  buildChecklistRows,
  buildChecklistSummary,
  buildTemplateDeleteMessage,
  buildTemplateRows,
  getChecklistItemChip,
} from '@/utils/onboardingDisplay.js'

describe('onboardingDisplay', () => {
  it('chips an item as Done or Pending', () => {
    expect(getChecklistItemChip(true)).toEqual({ label: 'Done', colorClass: 'bg-success-soft text-success' })
    expect(getChecklistItemChip(false)).toEqual({ label: 'Pending', colorClass: 'bg-warning-soft text-warning' })
  })

  it('summarizes the pending items or says all are done', () => {
    expect(buildChecklistSummary({ pending_count: 0, items: [{}, {}] })).toBe('All items done')
    expect(buildChecklistSummary({ pending_count: 2, items: [{}, {}, {}] })).toBe('2 of 3 items pending')
  })

  it('builds item rows with the document type, kind label and done text', () => {
    const itemRows = buildChecklistItemRows([
      { id: 1, label: 'Resume', kind: 'document', document_type: { id: 4, name: 'Resume' }, is_done: true, done_on: '2026-12-24', done_by: { id: 1, name: 'HR' } },
      { id: 2, label: 'Orientation', kind: 'orientation', document_type: null, is_done: false, done_on: null, done_by: null },
      { id: 3, label: 'Misc', kind: 'future_kind', document_type: null, is_done: false, done_on: null, done_by: null },
    ])
    expect(itemRows[0]).toMatchObject({ labelText: 'Resume · Resume', kindText: 'Document', isDone: true, doneText: 'Dec 24, 2026 · HR' })
    expect(itemRows[1]).toMatchObject({ labelText: 'Orientation', kindText: 'Orientation', isDone: false, doneText: '—' })
    expect(itemRows[2].kindText).toBe('future_kind')
  })

  it('builds checklist rows with progress, a link to the Onboarding tab and a string department', () => {
    const [checklistRow] = buildChecklistRows([
      {
        id: 1,
        employee: { id: 8, employee_no: 'E-0008', last_name: 'Cruz', first_name: 'Ana', department: 'Science' },
        template_name: 'Teacher',
        item_count: 5,
        pending_count: 2,
      },
    ])
    expect(checklistRow).toMatchObject({
      employee: 'E-0008 · Cruz, Ana',
      department: 'Science',
      template_name: 'Teacher',
      progress: '3 / 5',
      pendingChip: { label: 'Pending' },
    })
    expect(checklistRow.to).toEqual({ name: 'EmployeeDetail', params: { employeeId: '8' }, query: { tab: 'onboarding' } })
  })

  it('shows a dash for a null department and Done for a complete checklist', () => {
    const [checklistRow] = buildChecklistRows([
      { id: 1, employee: { id: 8, employee_no: 'E-1', last_name: 'A', first_name: 'B', department: null }, template_name: 'T', item_count: 2, pending_count: 0 },
    ])
    expect(checklistRow.department).toBe('—')
    expect(checklistRow.pendingChip.label).toBe('Done')
    expect(buildChecklistRows(undefined)).toEqual([])
  })

  it('builds template rows with the item count and default flag', () => {
    expect(buildTemplateRows([{ id: 1, name: 'Teacher', is_default: true, items: [{}, {}] }, { id: 2, name: 'Staff', is_default: false }])).toEqual([
      { id: 1, name: 'Teacher', item_count: 2, is_default: true },
      { id: 2, name: 'Staff', item_count: 0, is_default: false },
    ])
  })

  it('names the template in the delete message', () => {
    expect(buildTemplateDeleteMessage({ name: 'Teacher' })).toContain('"Teacher"')
  })
})
