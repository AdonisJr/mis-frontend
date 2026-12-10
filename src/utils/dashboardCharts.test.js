import { describe, expect, it } from 'vitest'
import {
  buildChartBars,
  buildColumnRects,
  buildDailyCollectionSeries,
  buildEnrollmentSeries,
  buildHourlyScanSeries,
  summarizeDailyCollections,
  summarizeEnrollment,
  summarizeHourlyScans,
} from '@/utils/dashboardCharts.js'

const SCHOOL_HOURS = Array.from({ length: 13 }, (_, index) => ({ hour: 6 + index, scan_count: index }))

describe('buildHourlyScanSeries', () => {
  it('renders 6 AM–6 PM as sent (13 rows in, 13 items out, first `6 AM`, last `6 PM`)', () => {
    const series = buildHourlyScanSeries(SCHOOL_HOURS)
    expect(series).toHaveLength(13)
    expect(series[0]).toEqual({ key: 'hour-6', label: '6 AM', value: 0, valueText: '0' })
    expect(series[12]).toEqual({ key: 'hour-18', label: '6 PM', value: 12, valueText: '12' })
    expect(buildHourlyScanSeries(null)).toEqual([])
  })

  it('drops rows with an invalid hour or count (`-1`, `24`, `\'7\'`, `7.5`, `scan_count: -1`)', () => {
    const series = buildHourlyScanSeries([
      { hour: -1, scan_count: 1 },
      { hour: 24, scan_count: 1 },
      { hour: '7', scan_count: 1 },
      { hour: 7.5, scan_count: 1 },
      { hour: 8, scan_count: -1 },
      { hour: 9, scan_count: 3 },
      null,
    ])
    expect(series.map((seriesItem) => seriesItem.key)).toEqual(['hour-9'])
  })

  it('sums duplicate hours', () => {
    const series = buildHourlyScanSeries([
      { hour: 8, scan_count: 2 },
      { hour: 9, scan_count: 1 },
      { hour: 8, scan_count: 3 },
    ])
    expect(series.map((seriesItem) => [seriesItem.key, seriesItem.value])).toEqual([
      ['hour-8', 5],
      ['hour-9', 1],
    ])
  })

  it('labels hours 12 AM and 12 PM', () => {
    const series = buildHourlyScanSeries([
      { hour: 0, scan_count: 1 },
      { hour: 12, scan_count: 1 },
      { hour: 13, scan_count: 1 },
    ])
    expect(series.map((seriesItem) => seriesItem.label)).toEqual(['12 AM', '12 PM', '1 PM'])
  })
})

describe('buildEnrollmentSeries', () => {
  const GRADE_ROWS = [
    { grade_level: { id: 1, name: 'Grade 7', stage: 'jhs' }, program: null, enrolled_count: 30 },
    { grade_level: { id: 5, name: 'Grade 11', stage: 'shs' }, program: { id: 2, code: 'STEM', name: 'Science' }, enrolled_count: 12 },
    { grade_level: { id: 5, name: 'Grade 11', stage: 'shs' }, program: { id: 3, code: 'ABM', name: 'Business' }, enrolled_count: 8 },
  ]

  it('makes one enrollment bar per row in server order (`Grade 7`, `Grade 11 · STEM`, `Grade 11 · ABM`)', () => {
    const series = buildEnrollmentSeries(GRADE_ROWS)
    expect(series.map((seriesItem) => seriesItem.label)).toEqual(['Grade 7', 'Grade 11 · STEM', 'Grade 11 · ABM'])
    expect(series.map((seriesItem) => seriesItem.value)).toEqual([30, 12, 8])
  })

  it('gives each enrollment row a unique key and skips a row without a grade level', () => {
    const series = buildEnrollmentSeries([...GRADE_ROWS, { grade_level: null, program: null, enrolled_count: 4 }, null])
    const keys = series.map((seriesItem) => seriesItem.key)
    expect(keys).toEqual(['grade-1-program-none', 'grade-5-program-2', 'grade-5-program-3'])
    expect(new Set(keys).size).toBe(3)
  })
})

describe('buildDailyCollectionSeries', () => {
  it('maps the daily rows as sent with `Dec 10` labels and cent values', () => {
    const series = buildDailyCollectionSeries({
      daily: [
        { date: '2026-12-09', count: 1, total: '1234.50' },
        { date: '2026-12-10', count: 0, total: '0.00' },
      ],
    })
    expect(series[0]).toEqual({ key: 'day-2026-12-09', label: 'Dec 9', value: 123450, valueText: '₱1,234.50' })
    expect(series[1]).toEqual({ key: 'day-2026-12-10', label: 'Dec 10', value: 0, valueText: '₱0.00' })
  })

  it('turns an invalid daily total into 0 and drops rows with an invalid date', () => {
    const series = buildDailyCollectionSeries({
      daily: [
        { date: '2026-12-09', count: 1, total: 'abc' },
        { date: '12/10/2026', count: 1, total: '5.00' },
        { count: 1, total: '5.00' },
      ],
    })
    expect(series).toHaveLength(1)
    expect(series[0].value).toBe(0)
    expect(buildDailyCollectionSeries({})).toEqual([])
  })
})

describe('chart geometry', () => {
  it('buildChartBars scales to the max, gives all 0 when the max is 0, and shows every Nth label', () => {
    const bars = buildChartBars([
      { key: 'a', label: 'A', value: 1, valueText: '1' },
      { key: 'b', label: 'B', value: 3, valueText: '3' },
    ])
    expect(bars.map((chartBar) => chartBar.percent)).toEqual([33.3, 100])

    const zeroBars = buildChartBars([{ key: 'a', label: 'A', value: 0, valueText: '0' }])
    expect(zeroBars[0].percent).toBe(0)

    const thirtyBars = buildChartBars(Array.from({ length: 30 }, (_, index) => ({ key: `k${index}`, label: 'L', value: index, valueText: '' })))
    const shownIndexes = thirtyBars.flatMap((chartBar, index) => (chartBar.isLabelShown ? [index] : []))
    expect(shownIndexes).toEqual([0, 5, 10, 15, 20, 25])
  })

  it('buildColumnRects places centred bars in the 100 × 40 box', () => {
    const rects = buildColumnRects(
      buildChartBars([
        { key: 'a', label: 'A', value: 2, valueText: '2' },
        { key: 'b', label: 'B', value: 1, valueText: '1' },
      ]),
    )
    expect(rects[0]).toMatchObject({ x: 5, width: 40, height: 40, y: 0 })
    expect(rects[1]).toMatchObject({ x: 55, width: 40, height: 20, y: 20 })
  })
})

describe('chart summaries', () => {
  it('summarizes hourly scans and enrollment, including the empty texts', () => {
    expect(summarizeHourlyScans(buildHourlyScanSeries(SCHOOL_HOURS))).toBe(
      '78 scans from 6 AM to 6 PM. Busiest hour: 6 PM with 12 scans.',
    )
    expect(summarizeHourlyScans(buildHourlyScanSeries([{ hour: 6, scan_count: 0 }]))).toBe('No scans yet today.')

    const enrollmentSeries = buildEnrollmentSeries([
      { grade_level: { id: 1, name: 'Grade 7' }, program: null, enrolled_count: 30 },
      { grade_level: { id: 5, name: 'Grade 11' }, program: { id: 2, code: 'STEM' }, enrolled_count: 12 },
    ])
    expect(summarizeEnrollment(enrollmentSeries)).toBe(
      '42 students enrolled across 2 grade levels and strands. Largest: Grade 7 with 30.',
    )
    expect(summarizeEnrollment([])).toBe('No enrollments yet.')
  })

  it('summarizes daily collections in pesos, including the empty text', () => {
    const dailySeries = buildDailyCollectionSeries({
      daily: [
        { date: '2026-12-09', count: 1, total: '100.00' },
        { date: '2026-12-10', count: 2, total: '250.50' },
      ],
    })
    expect(summarizeDailyCollections(dailySeries)).toBe('₱350.50 collected from Dec 9 to Dec 10. Highest day: Dec 10 with ₱250.50.')
    expect(summarizeDailyCollections(buildDailyCollectionSeries({ daily: [{ date: '2026-12-10', total: '0.00' }] }))).toBe(
      'No collections in the last 30 days.',
    )
  })
})
