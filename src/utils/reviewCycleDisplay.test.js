import { describe, it, expect } from 'vitest'
import {
  CYCLE_STATUS_OPTIONS,
  buildCycleConfirmMessage,
  buildCycleInfoItems,
  buildCycleRows,
  buildProgressDepartmentOptions,
  buildProgressRows,
  getCycleStatusChip,
} from '@/utils/reviewCycleDisplay.js'

const CYCLE = {
  id: 6,
  name: 'Annual 2026',
  school_year: { id: 1, name: '2026-2027' },
  period: 'Annual',
  start_date: '2026-06-01',
  due_date: '2026-07-01',
  status: 'open',
  opened_at: null,
  closed_at: null,
  review_count: 10,
  submitted_count: 4,
}

describe('reviewCycleDisplay', () => {
  it('chips open as success and the rest neutral, unknown with the raw text', () => {
    expect(CYCLE_STATUS_OPTIONS).toHaveLength(3)
    expect(getCycleStatusChip('open').colorClass).toBe('bg-success-soft text-success')
    expect(getCycleStatusChip('draft').colorClass).toBe('bg-neutral-soft text-neutral')
    expect(getCycleStatusChip('archived')).toEqual({ label: 'archived', colorClass: 'bg-neutral-soft text-neutral' })
  })

  it('builds list rows with progress and the detail link', () => {
    const [cycleRow] = buildCycleRows([CYCLE])
    expect(cycleRow.progress).toBe('4 / 10')
    expect(cycleRow.school_year).toBe('2026-2027')
    expect(cycleRow.to).toEqual({ name: 'ReviewCycleDetail', params: { cycleId: '6' } })
    expect(buildCycleRows(undefined)).toEqual([])
  })

  it('builds the info items', () => {
    const infoItems = buildCycleInfoItems(CYCLE)
    expect(infoItems.find((item) => item.label === 'Period').value).toBe('Annual')
    expect(infoItems.find((item) => item.label === 'Closed').value).toBe('—')
    expect(infoItems.find((item) => item.label === 'Submitted').value).toBe('4 / 10')
  })

  it('builds progress rows and department options', () => {
    const progress = [
      { department: { id: 2, name: 'Science' }, total: 5, not_started: 1, in_review: 1, submitted: 2, acknowledged: 1 },
      { department: null, total: 1, not_started: 1, in_review: 0, submitted: 0, acknowledged: 0 },
    ]
    const progressRows = buildProgressRows(progress)
    expect(progressRows[0].done).toBe('3 / 5')
    expect(progressRows[1].department).toBe('No department')
    expect(buildProgressDepartmentOptions(progress)).toEqual([{ value: '2', label: 'Science' }])
  })

  it('words the open, close and delete confirmations', () => {
    expect(buildCycleConfirmMessage(CYCLE, 'open')).toContain('Annual 2026')
    expect(buildCycleConfirmMessage(CYCLE, 'close')).toContain('Close')
    expect(buildCycleConfirmMessage(CYCLE, 'delete')).toContain('cannot be undone')
    expect(buildCycleConfirmMessage(CYCLE, 'other')).toBe('')
  })
})
