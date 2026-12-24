import { describe, it, expect } from 'vitest'
import {
  MOVE_STAGES,
  TERMINAL_STAGES,
  buildBoardColumns,
  buildStageEventRows,
  canHireApplication,
  getStageChip,
  isConfirmStage,
  isTerminalStage,
  listMoveTargets,
} from '@/utils/applicationStageDisplay.js'

function buildApplication(stage, patch = {}) {
  return { id: 1, stage, allowed_stages: [], applicant: { id: 2, purged_at: null }, ...patch }
}

describe('applicationStageDisplay', () => {
  it('colors the chips by stage and keeps an unknown stage as neutral raw text', () => {
    expect(getStageChip('hired').colorClass).toBe('bg-success-soft text-success')
    expect(getStageChip('rejected').colorClass).toBe('bg-danger-soft text-danger')
    expect(getStageChip('offer').colorClass).toBe('bg-warning-soft text-warning')
    expect(getStageChip('screening')).toEqual({ label: 'Screening', colorClass: 'bg-neutral-soft text-neutral' })
    expect(getStageChip('archived')).toEqual({ label: 'archived', colorClass: 'bg-neutral-soft text-neutral' })
  })

  it('keeps the move targets in order and drops hired and unknown values', () => {
    const application = buildApplication('applied', {
      allowed_stages: ['withdrawn', 'hired', 'interview', 'archived', 'screening'],
    })
    expect(listMoveTargets(application)).toEqual(['screening', 'interview', 'withdrawn'])
    expect(MOVE_STAGES).not.toContain('hired')
  })

  it('treats a non-array allowed_stages as no targets', () => {
    expect(listMoveTargets(buildApplication('applied', { allowed_stages: null }))).toEqual([])
    expect(listMoveTargets(null)).toEqual([])
  })

  it('asks for confirmation only for rejected and withdrawn', () => {
    expect(isConfirmStage('rejected')).toBe(true)
    expect(isConfirmStage('withdrawn')).toBe(true)
    expect(isConfirmStage('offer')).toBe(false)
  })

  it('marks hired, rejected and withdrawn as terminal', () => {
    expect(TERMINAL_STAGES).toEqual(['hired', 'rejected', 'withdrawn'])
    expect(isTerminalStage('rejected')).toBe(true)
    expect(isTerminalStage('offer')).toBe(false)
  })

  it('allows hiring only at the offer stage and never for a purged applicant', () => {
    expect(canHireApplication(buildApplication('offer'))).toBe(true)
    expect(canHireApplication(buildApplication('interview'))).toBe(false)
    expect(canHireApplication(buildApplication('offer', { applicant: { id: 2, purged_at: '2026-12-01T00:00:00Z' } }))).toBe(false)
  })

  it('hides the demo teaching column unless the opening needs it', () => {
    const columns = buildBoardColumns([buildApplication('applied')], { requires_demo_teaching: false })
    expect(columns.map((column) => column.key)).toEqual(['applied', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn'])
    expect(columns[0].applications).toHaveLength(1)
  })

  it('keeps the demo teaching column when a row sits in it', () => {
    const columns = buildBoardColumns([buildApplication('demo_teaching')], { requires_demo_teaching: false })
    expect(columns.map((column) => column.key)).toContain('demo_teaching')
    expect(buildBoardColumns([], { requires_demo_teaching: true }).map((column) => column.key)).toContain('demo_teaching')
  })

  it('lists stage events newest first with the from to text, actor and note', () => {
    const eventRows = buildStageEventRows([
      { id: 1, from_stage: null, to_stage: 'applied', note: null, actor: { id: 1, name: 'HR' }, created_at: '2026-12-24T01:00:00Z' },
      { id: 2, from_stage: 'applied', to_stage: 'screening', note: 'Good CV', actor: null, created_at: 'not a date' },
    ])
    expect(eventRows.map((eventRow) => eventRow.key)).toEqual([2, 1])
    expect(eventRows[0]).toEqual({ key: 2, text: 'Applied → Screening', timeText: '—', actorText: '—', noteText: 'Good CV' })
    expect(eventRows[1].text).toBe('Applied')
    expect(eventRows[1].actorText).toBe('HR')
    expect(eventRows[1].timeText).toBe('Dec 24, 2026, 9:00 AM')
  })
})
