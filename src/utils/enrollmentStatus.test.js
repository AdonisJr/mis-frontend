import { describe, it, expect } from 'vitest'
import {
  ENROLLMENT_STATUSES,
  ENROLLMENT_STATUS_OPTIONS,
  buildClosingConfirm,
  getEnrollmentStatusChip,
  listEnrollmentActions,
} from '@/utils/enrollmentStatus.js'

const ENROLLMENT = Object.freeze({
  status: 'enrolled',
  student: { first_name: 'Ana', middle_name: 'Reyes', last_name: 'Cruz' },
  section: { name: 'A', program: { code: 'STEM' } },
})

describe('ENROLLMENT_STATUS_OPTIONS', () => {
  it('lists the five statuses in order with their labels', () => {
    expect(ENROLLMENT_STATUSES).toEqual(['enrolled', 'moved', 'dropped', 'transferred', 'completed'])
    expect(ENROLLMENT_STATUS_OPTIONS.map((statusOption) => statusOption.label)).toEqual([
      'Enrolled',
      'Moved',
      'Dropped',
      'Transferred',
      'Completed',
    ])
  })
})

describe('getEnrollmentStatusChip', () => {
  it('shows enrolled in green', () => {
    expect(getEnrollmentStatusChip('enrolled')).toEqual({ label: 'Enrolled', colorClass: 'bg-success-soft text-success' })
  })

  it('colors the four closed statuses', () => {
    expect(getEnrollmentStatusChip('dropped').colorClass).toBe('bg-danger-soft text-danger')
    expect(getEnrollmentStatusChip('transferred').colorClass).toBe('bg-warning-soft text-warning')
    expect(getEnrollmentStatusChip('moved').colorClass).toBe('bg-neutral-soft text-neutral')
    expect(getEnrollmentStatusChip('completed')).toEqual({ label: 'Completed', colorClass: 'bg-neutral-soft text-neutral' })
  })

  it('keeps an unknown status visible as its raw text on the neutral chip', () => {
    expect(getEnrollmentStatusChip('archived')).toEqual({ label: 'archived', colorClass: 'bg-neutral-soft text-neutral' })
    expect(getEnrollmentStatusChip(undefined).label).toBe('')
  })
})

describe('listEnrollmentActions', () => {
  it('offers move, drop, transfer and complete for an enrolled record', () => {
    expect(listEnrollmentActions(ENROLLMENT)).toEqual(['move', 'drop', 'transfer', 'complete'])
  })

  it('offers nothing for each closed status', () => {
    for (const status of ['moved', 'dropped', 'transferred', 'completed']) {
      expect(listEnrollmentActions({ status })).toEqual([])
    }
  })

  it('offers nothing for a non-object or a record without a status', () => {
    expect(listEnrollmentActions(null)).toEqual([])
    expect(listEnrollmentActions({})).toEqual([])
  })
})

describe('buildClosingConfirm', () => {
  it('builds the drop, transfer and complete texts with the student and section names', () => {
    expect(buildClosingConfirm('drop', ENROLLMENT)).toEqual({
      title: 'Drop student',
      confirmLabel: 'Drop',
      message: 'Drop Cruz, Ana R. from A (STEM)? The record closes as dropped and cannot be changed.',
    })
    expect(buildClosingConfirm('transfer', ENROLLMENT)).toEqual({
      title: 'Transfer out',
      confirmLabel: 'Transfer',
      message:
        'Mark Cruz, Ana R. as transferred out of the school? The record in A (STEM) closes and cannot be changed.',
    })
    expect(buildClosingConfirm('complete', ENROLLMENT)).toEqual({
      title: 'Complete enrollment',
      confirmLabel: 'Complete',
      message: 'Mark Cruz, Ana R. as completed in A (STEM)? The record closes and cannot be changed.',
    })
  })

  it('returns null for move and for an unknown action', () => {
    expect(buildClosingConfirm('move', ENROLLMENT)).toBeNull()
    expect(buildClosingConfirm('archive', ENROLLMENT)).toBeNull()
  })
})
