import { describe, it, expect } from 'vitest'
import {
  REVIEW_SCOPE_HR,
  REVIEW_SCOPE_QUEUE,
  buildObservationRows,
  buildOwnReviewRows,
  buildReviewEventRows,
  buildReviewHistoryRows,
  buildReviewRows,
  buildReviewSummarySections,
  buildScoreTrendSeries,
  formatAcknowledgmentText,
  formatReviewerName,
  getRatingChip,
  getReviewStatusChip,
  hasReviewAction,
  listReviewActions,
  summarizeScoreTrend,
} from '@/utils/performanceReviewDisplay.js'

const REVIEW = {
  id: 3,
  cycle: { id: 1, name: 'Annual 2026', period: 'Annual' },
  employee: { id: 9, employee_no: 'E-009', last_name: 'Cruz', first_name: 'Ana', department: 'Science' },
  reviewer: { id: 4, last_name: 'Reyes', first_name: 'Ben' },
  status: 'submitted',
  overall_score: '3.75',
  rating_label: 'Very satisfactory',
  submitted_at: null,
  allowed_actions: ['reopen', 'acknowledge', 'unknown', 'reassign', 'submit'],
}

describe('performanceReviewDisplay', () => {
  it('chips each status, unknown ones neutral with the raw text', () => {
    expect(getReviewStatusChip('acknowledged').colorClass).toBe('bg-success-soft text-success')
    expect(getReviewStatusChip('submitted').colorClass).toBe('bg-accent-soft text-accent')
    expect(getReviewStatusChip('in_review').colorClass).toBe('bg-warning-soft text-warning')
    expect(getReviewStatusChip('not_started').label).toBe('Not started')
    expect(getReviewStatusChip('weird')).toEqual({ label: 'weird', colorClass: 'bg-neutral-soft text-neutral' })
  })

  it('colors the rating by band and falls back to a dash', () => {
    expect(getRatingChip('1.00', 'Poor').colorClass).toBe('bg-danger-soft text-danger')
    expect(getRatingChip('2.00', 'Fair').colorClass).toBe('bg-warning-soft text-warning')
    expect(getRatingChip('3.00', 'Satisfactory').colorClass).toBe('bg-neutral-soft text-neutral')
    expect(getRatingChip('4.50', 'Outstanding').colorClass).toBe('bg-success-soft text-success')
    expect(getRatingChip(null, null)).toEqual({ label: '—', colorClass: 'bg-neutral-soft text-neutral' })
  })

  it('keeps only known actions, and drops HR-only actions in the queue scope', () => {
    expect(listReviewActions(REVIEW, REVIEW_SCOPE_HR)).toEqual(['reopen', 'acknowledge', 'reassign', 'submit'])
    expect(listReviewActions(REVIEW, REVIEW_SCOPE_QUEUE)).toEqual(['submit'])
    expect(listReviewActions(null, REVIEW_SCOPE_HR)).toEqual([])
    expect(hasReviewAction(REVIEW, 'submit')).toBe(true)
    expect(hasReviewAction(REVIEW, 'score')).toBe(false)
  })

  it('names the reviewer or says Unassigned', () => {
    expect(formatReviewerName(REVIEW)).toBe('Reyes, Ben')
    expect(formatReviewerName({ reviewer: null })).toBe('Unassigned')
    expect(formatAcknowledgmentText({ acknowledgment_method: 'paper' })).toBe('Acknowledged on paper.')
    expect(formatAcknowledgmentText({ acknowledgment_method: null })).toBe('')
  })

  it('builds list rows with the link to the chosen route', () => {
    const [reviewRow] = buildReviewRows([REVIEW], 'ReviewQueueReview')
    expect(reviewRow.employee).toBe('E-009 · Cruz, Ana')
    expect(reviewRow.hasReviewer).toBe(true)
    expect(reviewRow.to).toEqual({ name: 'ReviewQueueReview', params: { reviewId: '3' } })
    expect(buildReviewRows(null, 'X')).toEqual([])
  })

  it('shows history newest first while own rows keep the order', () => {
    const olderReview = { ...REVIEW, id: 1 }
    const newerReview = { ...REVIEW, id: 2 }
    expect(buildReviewHistoryRows([olderReview, newerReview]).map((row) => row.id)).toEqual([2, 1])
    expect(buildOwnReviewRows([olderReview, newerReview]).map((row) => row.id)).toEqual([1, 2])
    expect(buildReviewHistoryRows([REVIEW])[0].submitted).toBe('—')
  })

  it('builds a score trend of the scored rows, oldest first', () => {
    const series = buildScoreTrendSeries([{ ...REVIEW, id: 1, overall_score: null }, { ...REVIEW, id: 2 }, { ...REVIEW, id: 5, overall_score: '4.10' }])
    expect(series.map((seriesItem) => seriesItem.valueText)).toEqual(['3.75', '4.10'])
    expect(series[0].value).toBe(3.75)
    expect(summarizeScoreTrend(series)).toBe('Latest 4.10 · 2 scored reviews')
    expect(summarizeScoreTrend([])).toBe('')
  })

  it('lists events newest first with labels', () => {
    const eventRows = buildReviewEventRows([
      { id: 1, action: 'start', actor: { name: 'Hr' }, created_at: '2026-06-01T01:00:00Z', note: null },
      { id: 2, action: 'reassign', actor: { name: 'Hr' }, reviewer: { last_name: 'Reyes', first_name: 'Ben' }, created_at: '2026-06-02T01:00:00Z', note: 'x' },
      { id: 3, action: 'mystery', actor: { name: 'Hr' }, created_at: '2026-06-01T01:00:00Z', note: null },
    ])
    expect(eventRows.map((eventRow) => eventRow.label)).toEqual(['Reviewer changed', 'mystery', 'Started'])
    expect(eventRows[0].reviewerText).toBe('Reyes, Ben')
  })

  it('builds observation rows', () => {
    const [observationRow] = buildObservationRows([{ id: 2, observed_on: '2026-06-15', observer_name: 'Ana', class_label: 'G7', score: 4, notes: null, recorded_by: { name: 'Hr' } }])
    expect(observationRow).toMatchObject({ score: '4 / 5', notes: '—', recorded_by: 'Hr', observed_on: 'Jun 15, 2026' })
    expect(buildObservationRows(null)).toEqual([])
  })

  it('builds the summary sections with the scale label', () => {
    const summarySections = buildReviewSummarySections({
      scale_labels: ['Poor', 'Fair', 'Satisfactory', 'Very satisfactory', 'Outstanding'],
      sections: [{ id: 1, title: 'Teaching', criteria: [{ id: 5, description: 'Plans', weight: '50.00', score: 4, comment: null }, { id: 6, description: 'Mgmt', weight: '50.00', score: null, comment: null }] }],
    })
    expect(summarySections[0].criteria[0].scoreText).toBe('4 · Very satisfactory')
    expect(summarySections[0].criteria[0].weightText).toBe('50.00%')
    expect(summarySections[0].criteria[1].scoreText).toBe('—')
    expect(buildReviewSummarySections({})).toEqual([])
  })
})
