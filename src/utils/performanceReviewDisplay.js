import { PERFORMANCE_REVIEW_ROUTE_NAME } from '@/routeNames.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { findRatingBand, toHundredths } from '@/utils/performanceScore.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatManilaTimestamp } from '@/utils/timekeepingRequestDisplay.js'

const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const SUCCESS_CHIP_CLASS = 'bg-success-soft text-success'
const WARNING_CHIP_CLASS = 'bg-warning-soft text-warning'
const DANGER_CHIP_CLASS = 'bg-danger-soft text-danger'
const ACCENT_CHIP_CLASS = 'bg-accent-soft text-accent'
const DOT_SEPARATOR = ' · '
const UNASSIGNED_TEXT = 'Unassigned'
const EVENT_REASSIGN = 'reassign'
const LOW_BAND = 1
const MID_LOW_BAND = 2
const MID_BAND = 3

export const REVIEW_SCOPE_HR = 'hr'
export const REVIEW_SCOPE_QUEUE = 'queue'

function freezeOptions(options) {
  return Object.freeze(options.map((option) => Object.freeze(option)))
}

// mirrors be PerformanceReview::STATUSES
export const REVIEW_STATUS_OPTIONS = freezeOptions([
  { value: 'not_started', label: 'Not started' },
  { value: 'in_review', label: 'In review' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'acknowledged', label: 'Acknowledged' },
])

const STATUS_CHIP_CLASSES = Object.freeze({
  not_started: NEUTRAL_CHIP_CLASS,
  in_review: WARNING_CHIP_CLASS,
  submitted: ACCENT_CHIP_CLASS,
  acknowledged: SUCCESS_CHIP_CLASS,
})

export function getReviewStatusChip(status) {
  const matchedOption = REVIEW_STATUS_OPTIONS.find((option) => option.value === status)
  if (!matchedOption) return { label: String(status), colorClass: NEUTRAL_CHIP_CLASS }
  return { label: matchedOption.label, colorClass: STATUS_CHIP_CLASSES[status] }
}

function getBandColorClass(ratingBand) {
  if (ratingBand === LOW_BAND) return DANGER_CHIP_CLASS
  if (ratingBand === MID_LOW_BAND) return WARNING_CHIP_CLASS
  if (ratingBand === MID_BAND) return NEUTRAL_CHIP_CLASS
  return SUCCESS_CHIP_CLASS
}

export function getRatingChip(overallScore, ratingLabel) {
  const labelText = typeof ratingLabel === 'string' && ratingLabel !== '' ? ratingLabel : NO_VALUE_LABEL
  const ratingBand = findRatingBand(toHundredths(overallScore))
  if (ratingBand === null) return { label: labelText, colorClass: NEUTRAL_CHIP_CLASS }
  return { label: labelText, colorClass: getBandColorClass(ratingBand) }
}

// the actions a review page knows; be may add more later and they are dropped
const KNOWN_ACTIONS = Object.freeze(['score', 'goals', 'observe', 'reassign', 'submit', 'reopen', 'acknowledge'])
const HR_ONLY_ACTIONS = Object.freeze(['reassign', 'reopen', 'acknowledge'])

export function listReviewActions(review, reviewScope) {
  const allowedActions = Array.isArray(review?.allowed_actions) ? review.allowed_actions : []
  const knownActions = allowedActions.filter((reviewAction) => KNOWN_ACTIONS.includes(reviewAction))
  if (reviewScope !== REVIEW_SCOPE_QUEUE) return knownActions
  return knownActions.filter((reviewAction) => !HR_ONLY_ACTIONS.includes(reviewAction))
}

export function hasReviewAction(review, reviewAction) {
  return Array.isArray(review?.allowed_actions) && review.allowed_actions.includes(reviewAction)
}

export function formatReviewerName(review) {
  const reviewerName = formatEmployeeName(review?.reviewer)
  return reviewerName === '' ? UNASSIGNED_TEXT : reviewerName
}

function formatEmployeeLabel(employee) {
  return `${employee?.employee_no ?? ''}${DOT_SEPARATOR}${formatEmployeeName(employee)}`
}

function formatScoreCell(overallScore) {
  return typeof overallScore === 'string' && overallScore !== '' ? overallScore : NO_VALUE_LABEL
}

export const REVIEW_LIST_COLUMNS = freezeOptions([
  { key: 'employee', label: 'Employee' },
  { key: 'department', label: 'Department' },
  { key: 'reviewer', label: 'Reviewer' },
  { key: 'status', label: 'Status' },
  { key: 'score', label: 'Score' },
  { key: 'rating', label: 'Rating' },
])

export const REVIEW_QUEUE_COLUMNS = freezeOptions([{ key: 'cycle', label: 'Cycle' }, ...REVIEW_LIST_COLUMNS])

export function buildReviewRows(reviews, detailRouteName) {
  if (!Array.isArray(reviews)) return []
  return reviews.map((review) => ({
    id: review.id,
    cycle: review.cycle?.name ?? NO_VALUE_LABEL,
    employee: formatEmployeeLabel(review.employee),
    department: review.employee?.department ?? NO_VALUE_LABEL,
    reviewer: formatReviewerName(review),
    hasReviewer: review.reviewer !== null && review.reviewer !== undefined,
    status: review.status,
    score: formatScoreCell(review.overall_score),
    overall_score: review.overall_score,
    rating_label: review.rating_label,
    rating: review.rating_label ?? NO_VALUE_LABEL,
    to: { name: detailRouteName, params: { reviewId: String(review.id) } },
  }))
}

export const REVIEW_HISTORY_COLUMNS = freezeOptions([
  { key: 'cycle', label: 'Cycle' },
  { key: 'period', label: 'Period' },
  { key: 'reviewer', label: 'Reviewer' },
  { key: 'status', label: 'Status' },
  { key: 'score', label: 'Score' },
  { key: 'rating', label: 'Rating' },
  { key: 'submitted', label: 'Submitted' },
])

function buildHistoryRow(review) {
  return {
    id: review.id,
    cycle: review.cycle?.name ?? NO_VALUE_LABEL,
    period: review.cycle?.period ?? NO_VALUE_LABEL,
    reviewer: formatReviewerName(review),
    status: review.status,
    score: formatScoreCell(review.overall_score),
    overall_score: review.overall_score,
    rating_label: review.rating_label,
    rating: review.rating_label ?? NO_VALUE_LABEL,
    submitted: typeof review.submitted_at === 'string' ? formatManilaTimestamp(review.submitted_at) : NO_VALUE_LABEL,
    to: { name: PERFORMANCE_REVIEW_ROUTE_NAME, params: { reviewId: String(review.id) } },
  }
}

export function buildReviewHistoryRows(reviews) {
  if (!Array.isArray(reviews)) return []
  return reviews.map(buildHistoryRow).reverse()
}

export function buildOwnReviewRows(reviews) {
  if (!Array.isArray(reviews)) return []
  return reviews.map(buildHistoryRow)
}

export function buildScoreTrendSeries(reviews) {
  if (!Array.isArray(reviews)) return []
  return reviews
    .filter((review) => typeof review.overall_score === 'string' && review.overall_score !== '')
    .map((review) => ({
      key: `review-${review.id}`,
      label: review.cycle?.name ?? NO_VALUE_LABEL,
      value: Number(review.overall_score),
      valueText: review.overall_score,
    }))
}

export function summarizeScoreTrend(series) {
  if (!Array.isArray(series) || series.length === 0) return ''
  return `Latest ${series[series.length - 1].valueText}${DOT_SEPARATOR}${series.length} scored reviews`
}

export const EVENT_ACTION_LABELS = Object.freeze({
  start: 'Started',
  submit: 'Submitted',
  reopen: 'Reopened',
  acknowledge: 'Acknowledged',
  reassign: 'Reviewer changed',
})

function compareEventsNewestFirst(firstEvent, secondEvent) {
  const timeDifference = Date.parse(secondEvent.created_at) - Date.parse(firstEvent.created_at)
  if (Number.isFinite(timeDifference) && timeDifference !== 0) return timeDifference
  return secondEvent.id - firstEvent.id
}

export function buildReviewEventRows(events) {
  if (!Array.isArray(events)) return []
  return [...events].sort(compareEventsNewestFirst).map((reviewEvent) => ({
    key: `event-${reviewEvent.id}`,
    label: EVENT_ACTION_LABELS[reviewEvent.action] ?? String(reviewEvent.action),
    actorText: reviewEvent.actor?.name ?? NO_VALUE_LABEL,
    reviewerText: reviewEvent.action === EVENT_REASSIGN ? formatReviewerName(reviewEvent) : '',
    note: reviewEvent.note ?? '',
    timeText: formatManilaTimestamp(reviewEvent.created_at),
  }))
}

function formatCriterionScore(criterion, scaleLabels) {
  if (!Number.isInteger(criterion.score)) return NO_VALUE_LABEL
  const scaleLabel = Array.isArray(scaleLabels) ? scaleLabels[criterion.score - 1] : undefined
  return scaleLabel ? `${criterion.score}${DOT_SEPARATOR}${scaleLabel}` : String(criterion.score)
}

export function buildReviewSummarySections(review) {
  if (!Array.isArray(review?.sections)) return []
  return review.sections.map((section) => ({
    key: `section-${section.id}`,
    title: section.title,
    criteria: section.criteria.map((criterion) => ({
      key: `criterion-${criterion.id}`,
      description: criterion.description,
      weightText: `${criterion.weight}%`,
      scoreText: formatCriterionScore(criterion, review.scale_labels),
      comment: criterion.comment ?? '',
    })),
  }))
}

// mirrors be PerformanceReview::METHOD_EMPLOYEE / METHOD_PAPER
const ACKNOWLEDGMENT_METHOD_TEXTS = Object.freeze({
  employee: 'Acknowledged by the employee.',
  paper: 'Acknowledged on paper.',
})

export function formatAcknowledgmentText(review) {
  return ACKNOWLEDGMENT_METHOD_TEXTS[review?.acknowledgment_method] ?? ''
}

export const OBSERVATION_COLUMNS = freezeOptions([
  { key: 'observed_on', label: 'Date' },
  { key: 'observer_name', label: 'Observer' },
  { key: 'class_label', label: 'Class' },
  { key: 'score', label: 'Score' },
  { key: 'notes', label: 'Notes' },
  { key: 'recorded_by', label: 'Recorded by' },
])

export function buildObservationRows(observations) {
  if (!Array.isArray(observations)) return []
  return observations.map((observation) => ({
    id: observation.id,
    observed_on: formatDisplayDate(observation.observed_on),
    observer_name: observation.observer_name,
    class_label: observation.class_label,
    score: `${observation.score} / 5`,
    notes: observation.notes ?? NO_VALUE_LABEL,
    recorded_by: observation.recorded_by?.name ?? NO_VALUE_LABEL,
  }))
}
