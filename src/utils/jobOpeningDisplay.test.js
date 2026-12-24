import { describe, it, expect } from 'vitest'
import {
  buildJobOpeningRows,
  buildOpeningInfoItems,
  canDeleteOpening,
  formatOpeningTitle,
  getOpeningStatusChip,
  listOpeningStatusActions,
} from '@/utils/jobOpeningDisplay.js'

describe('jobOpeningDisplay', () => {
  it('maps statuses to chips and keeps an unknown status as neutral raw text', () => {
    expect(getOpeningStatusChip('open')).toEqual({ label: 'Open', colorClass: 'bg-success-soft text-success' })
    expect(getOpeningStatusChip('on_hold').colorClass).toBe('bg-warning-soft text-warning')
    expect(getOpeningStatusChip('draft').colorClass).toBe('bg-neutral-soft text-neutral')
    expect(getOpeningStatusChip('closed').label).toBe('Closed')
    expect(getOpeningStatusChip('paused')).toEqual({ label: 'paused', colorClass: 'bg-neutral-soft text-neutral' })
  })

  it('builds the title from the position and department, falling back to the id', () => {
    expect(formatOpeningTitle({ id: 4, position: { title: 'Teacher' }, department: { name: 'Science' } })).toBe(
      'Teacher — Science',
    )
    expect(formatOpeningTitle({ id: 4, position: { title: 'Teacher' }, department: null })).toBe('Teacher')
    expect(formatOpeningTitle({ id: 4, position: null, department: null })).toBe('Opening #4')
  })

  it('builds list rows', () => {
    const rows = buildJobOpeningRows([
      {
        id: 1,
        position: { title: 'Teacher' },
        department: null,
        employment_type: 'regular',
        slots: 2,
        application_count: 3,
        status: 'open',
        opened_on: '2026-12-01',
      },
    ])
    expect(rows).toEqual([
      {
        id: 1,
        title: 'Teacher',
        employment_type: 'Regular',
        slots: 2,
        application_count: 3,
        status: 'open',
        opened_on: 'Dec 1, 2026',
      },
    ])
    expect(buildJobOpeningRows(null)).toEqual([])
  })

  it('builds the info items with dashes for blanks', () => {
    const infoItems = buildOpeningInfoItems({
      employment_type: 'part_time',
      slots: 1,
      requires_demo_teaching: true,
      opened_on: '2026-12-01',
      closed_on: null,
      description: null,
      qualifications: 'LET',
    })
    expect(infoItems).toEqual([
      { label: 'Type', value: 'Part time' },
      { label: 'Slots', value: '1' },
      { label: 'Demo teaching', value: 'Yes' },
      { label: 'Opened', value: 'Dec 1, 2026' },
      { label: 'Closed', value: '—' },
      { label: 'Description', value: '—' },
      { label: 'Qualifications', value: 'LET' },
    ])
  })

  it('lists every status action except the current one and never targets draft', () => {
    expect(listOpeningStatusActions('draft').map((action) => action.label)).toEqual(['Open', 'Put on hold', 'Close'])
    expect(listOpeningStatusActions('open')).toEqual([
      { status: 'on_hold', label: 'Put on hold' },
      { status: 'closed', label: 'Close' },
    ])
    expect(listOpeningStatusActions('on_hold')[0]).toEqual({ status: 'open', label: 'Reopen' })
    expect(listOpeningStatusActions('closed').map((action) => action.status)).toEqual(['open', 'on_hold'])
  })

  it('allows deleting only an opening without applicants', () => {
    expect(canDeleteOpening({ application_count: 0 })).toBe(true)
    expect(canDeleteOpening({ application_count: 2 })).toBe(false)
    expect(canDeleteOpening(null)).toBe(false)
  })
})
