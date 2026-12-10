import { formatPesoFromCents, toCents } from '@/utils/moneyDisplay.js'

const FIRST_HOUR = 0
const LAST_HOUR = 23
const HOURS_PER_HALF_DAY = 12
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_LABEL_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const GRADE_PROGRAM_SEPARATOR = ' · '
const MAX_SHOWN_LABELS = 6
const PERCENT_SCALE = 100
const PERCENT_ROUNDING_SCALE = 10
const COLUMN_BOX_WIDTH = 100
const COLUMN_BOX_HEIGHT = 40
const COLUMN_FILL_RATIO = 0.8
const GEOMETRY_ROUNDING_SCALE = 100
const NO_SCANS_SUMMARY = 'No scans yet today.'
const NO_ENROLLMENTS_SUMMARY = 'No enrollments yet.'
const NO_COLLECTIONS_SUMMARY = 'No collections in the last 30 days.'

function isNonNegativeInteger(candidate) {
  return Number.isInteger(candidate) && candidate >= 0
}

function isValidHourRow(hourRow) {
  return Number.isInteger(hourRow?.hour) && hourRow.hour >= FIRST_HOUR && hourRow.hour <= LAST_HOUR && isNonNegativeInteger(hourRow.scan_count)
}

function formatHourLabel(hour) {
  const meridiem = hour < HOURS_PER_HALF_DAY ? 'AM' : 'PM'
  return `${hour % HOURS_PER_HALF_DAY || HOURS_PER_HALF_DAY} ${meridiem}`
}

function sumScanCountsByHour(scansPerHour) {
  const scanCounts = new Map()
  for (const hourRow of scansPerHour.filter(isValidHourRow)) {
    scanCounts.set(hourRow.hour, (scanCounts.get(hourRow.hour) ?? 0) + hourRow.scan_count)
  }
  return scanCounts
}

export function buildHourlyScanSeries(scansPerHour) {
  if (!Array.isArray(scansPerHour)) return []
  return [...sumScanCountsByHour(scansPerHour)].map(([hour, scanCount]) => ({
    key: `hour-${hour}`,
    label: formatHourLabel(hour),
    value: scanCount,
    valueText: String(scanCount),
  }))
}

function buildEnrollmentLabel(gradeRow) {
  const gradeName = gradeRow.grade_level.name
  if (gradeRow.program === null || typeof gradeRow.program !== 'object') return gradeName
  return `${gradeName}${GRADE_PROGRAM_SEPARATOR}${gradeRow.program.code}`
}

function buildEnrollmentItem(gradeRow) {
  const enrolledCount = isNonNegativeInteger(gradeRow.enrolled_count) ? gradeRow.enrolled_count : 0
  return {
    key: `grade-${gradeRow.grade_level.id}-program-${gradeRow.program?.id ?? 'none'}`,
    label: buildEnrollmentLabel(gradeRow),
    value: enrolledCount,
    valueText: String(enrolledCount),
  }
}

export function buildEnrollmentSeries(byGradeLevel) {
  if (!Array.isArray(byGradeLevel)) return []
  const hasGradeLevel = (gradeRow) => gradeRow?.grade_level !== null && typeof gradeRow?.grade_level === 'object'
  return byGradeLevel.filter(hasGradeLevel).map(buildEnrollmentItem)
}

function formatDayLabel(dateText) {
  const [, year, month, day] = DATE_PATTERN.exec(dateText)
  return DAY_LABEL_FORMAT.format(new Date(Date.UTC(Number(year), Number(month) - 1, Number(day))))
}

function buildDailyItem(dailyRow) {
  const totalCents = toCents(dailyRow.total) ?? 0
  return {
    key: `day-${dailyRow.date}`,
    label: formatDayLabel(dailyRow.date),
    value: totalCents,
    valueText: formatPesoFromCents(totalCents),
  }
}

export function buildDailyCollectionSeries(collections) {
  const dailyRows = collections?.daily
  if (!Array.isArray(dailyRows)) return []
  const hasValidDate = (dailyRow) => typeof dailyRow?.date === 'string' && DATE_PATTERN.test(dailyRow.date)
  return dailyRows.filter(hasValidDate).map(buildDailyItem)
}

function roundTo(numberValue, scale) {
  return Math.round(numberValue * scale) / scale
}

function findMaxValue(series) {
  return series.reduce((maxValue, seriesItem) => Math.max(maxValue, seriesItem.value), 0)
}

export function buildChartBars(series) {
  const maxValue = findMaxValue(series)
  const labelStep = Math.ceil(series.length / MAX_SHOWN_LABELS)
  return series.map((seriesItem, index) => ({
    ...seriesItem,
    percent: maxValue === 0 ? 0 : roundTo((seriesItem.value / maxValue) * PERCENT_SCALE, PERCENT_ROUNDING_SCALE),
    isLabelShown: index % labelStep === 0,
  }))
}

export function buildColumnRects(chartBars) {
  const slotWidth = COLUMN_BOX_WIDTH / chartBars.length
  return chartBars.map((chartBar, index) => {
    const height = (chartBar.percent / PERCENT_SCALE) * COLUMN_BOX_HEIGHT
    return {
      ...chartBar,
      x: roundTo(index * slotWidth + (slotWidth * (1 - COLUMN_FILL_RATIO)) / 2, GEOMETRY_ROUNDING_SCALE),
      y: roundTo(COLUMN_BOX_HEIGHT - height, GEOMETRY_ROUNDING_SCALE),
      width: roundTo(slotWidth * COLUMN_FILL_RATIO, GEOMETRY_ROUNDING_SCALE),
      height: roundTo(height, GEOMETRY_ROUNDING_SCALE),
    }
  })
}

function findPeakItem(series) {
  return series.reduce((peakItem, seriesItem) => (seriesItem.value > peakItem.value ? seriesItem : peakItem))
}

function sumValues(series) {
  return series.reduce((totalValue, seriesItem) => totalValue + seriesItem.value, 0)
}

export function summarizeHourlyScans(series) {
  const totalScans = sumValues(series)
  if (totalScans === 0) return NO_SCANS_SUMMARY
  const peakItem = findPeakItem(series)
  const range = `from ${series[0].label} to ${series[series.length - 1].label}`
  return `${totalScans} scans ${range}. Busiest hour: ${peakItem.label} with ${peakItem.value} scans.`
}

export function summarizeEnrollment(series) {
  const totalStudents = sumValues(series)
  if (totalStudents === 0) return NO_ENROLLMENTS_SUMMARY
  const peakItem = findPeakItem(series)
  return `${totalStudents} students enrolled across ${series.length} grade levels and strands. Largest: ${peakItem.label} with ${peakItem.value}.`
}

export function summarizeDailyCollections(series) {
  const totalCents = sumValues(series)
  if (totalCents === 0) return NO_COLLECTIONS_SUMMARY
  const peakItem = findPeakItem(series)
  const range = `from ${series[0].label} to ${series[series.length - 1].label}`
  return `${formatPesoFromCents(totalCents)} collected ${range}. Highest day: ${peakItem.label} with ${peakItem.valueText}.`
}
