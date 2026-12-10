import { describe, it, expect } from 'vitest'
import {
  REQUIREMENT_STATUS_OPTIONS,
  buildEnrollWarningText,
  buildHistoryLine,
  formatAdmissionType,
  formatFileSize,
  formatIncompleteBadge,
  formatReceivedBy,
  getRequirementStatusChip,
  isIncompleteCount,
} from '@/utils/studentRequirementDisplay.js'

describe('status chips and options', () => {
  it('colours each status and falls back to Pending for an unknown one', () => {
    expect(getRequirementStatusChip('pending').colorClass).toBe('bg-warning-soft text-warning')
    expect(getRequirementStatusChip('submitted').colorClass).toBe('bg-success-soft text-success')
    expect(getRequirementStatusChip('waived').colorClass).toBe('bg-neutral-soft text-neutral')
    expect(getRequirementStatusChip('lost').label).toBe('Pending')
  })

  it('lists Pending, Submitted, Waived in order', () => {
    expect(REQUIREMENT_STATUS_OPTIONS.map((option) => option.label)).toEqual(['Pending', 'Submitted', 'Waived'])
  })
})

describe('incomplete count', () => {
  it('shows the badge text for a positive integer only', () => {
    expect(formatIncompleteBadge(3)).toBe('Incomplete requirements (3)')
    for (const noBadge of [0, null, undefined, -1, '3', 1.5]) expect(formatIncompleteBadge(noBadge)).toBe('')
  })

  it('tells integers above zero from everything else', () => {
    expect(isIncompleteCount(1)).toBe(true)
    expect(isIncompleteCount(0)).toBe(false)
    expect(isIncompleteCount('3')).toBe(false)
  })

  it('words the enroll warning in singular and plural, and not at all for 0', () => {
    expect(buildEnrollWarningText(3)).toBe('3 required items are still pending. You can still enroll this student.')
    expect(buildEnrollWarningText(1)).toBe('1 required item is still pending. You can still enroll this student.')
    expect(buildEnrollWarningText(0)).toBe('')
  })
})

describe('item text', () => {
  it('shows who received it, or a dash', () => {
    expect(formatReceivedBy({ received_by: { id: 2, name: 'Ana Reyes' } })).toBe('Ana Reyes')
    expect(formatReceivedBy({ received_by: null })).toBe('—')
  })

  it('formats file sizes in KB and MB', () => {
    expect(formatFileSize(831488)).toBe('812 KB')
    expect(formatFileSize(5033165)).toBe('4.8 MB')
    expect(formatFileSize(500)).toBe('500 B')
  })

  it('labels an admission type', () => {
    expect(formatAdmissionType('transferee')).toBe('Transferee')
    expect(formatAdmissionType(null)).toBe('—')
  })
})

describe('buildHistoryLine', () => {
  it('shows the status arrow, user and Manila time', () => {
    const historyLine = buildHistoryLine({
      id: 4,
      old_status: 'pending',
      new_status: 'submitted',
      changed_fields: [],
      user: { id: 2, name: 'Ana Reyes' },
      created_at: '2026-12-09T16:30:00Z',
    })
    expect(historyLine).toEqual({
      key: 4,
      statusText: 'Pending → Submitted',
      changedText: '',
      byText: 'by Ana Reyes',
      whenText: 'Dec 10, 2026, 12:30 AM',
    })
  })

  it('says the status is unchanged and lists the changed fields', () => {
    const historyLine = buildHistoryLine({
      id: 5,
      old_status: 'submitted',
      new_status: 'submitted',
      changed_fields: ['remarks', 'file'],
      user: { id: 2, name: 'Ana Reyes' },
      created_at: '2026-12-09T16:30:00Z',
    })
    expect(historyLine.statusText).toBe('Status unchanged (Submitted)')
    expect(historyLine.changedText).toBe('Changed: remarks, file')
  })
})
