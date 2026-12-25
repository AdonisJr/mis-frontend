import { describe, it, expect } from 'vitest'
import scoreFixture from '@/utils/performance-score.json'
import {
  computeWeightTotal,
  computeWeightedScore,
  findRatingBand,
  formatScoreText,
  getRatingLabel,
  toHundredths,
} from '@/utils/performanceScore.js'

const SCALE_LABELS = scoreFixture.scale_labels

describe('performanceScore parity with the be fixture', () => {
  it.each(scoreFixture.score_cases.map((scoreCase) => [scoreCase.name, scoreCase]))('scores %s', (_caseName, scoreCase) => {
    const scoreHundredths = computeWeightedScore(scoreCase.criteria)
    expect(formatScoreText(scoreHundredths)).toBe(scoreCase.overall_score)
    expect(getRatingLabel(SCALE_LABELS, findRatingBand(scoreHundredths))).toBe(scoreCase.rating_label)
  })

  it.each(scoreFixture.band_cases.map((bandCase) => [bandCase.overall_score, bandCase]))('bands %s', (_scoreText, bandCase) => {
    const scoreHundredths = toHundredths(bandCase.overall_score)
    expect(getRatingLabel(SCALE_LABELS, findRatingBand(scoreHundredths))).toBe(bandCase.rating_label)
  })
})

describe('performanceScore helpers', () => {
  it('totals weights without float error', () => {
    expect(computeWeightTotal(['33.33', '33.33', '33.34'])).toBe(10000)
  })

  it('returns null for an unparseable weight', () => {
    expect(computeWeightTotal(['25', 'abc'])).toBeNull()
  })

  it('returns null for a missing score, a score of 6 or weights not totalling 100', () => {
    expect(computeWeightedScore([{ weight: '50.00', score: 4 }, { weight: '50.00', score: '' }])).toBeNull()
    expect(computeWeightedScore([{ weight: '100.00', score: '6' }])).toBeNull()
    expect(computeWeightedScore([{ weight: '99.99', score: 4 }])).toBeNull()
  })

  it('treats string scores like numbers', () => {
    const textCriteria = [{ weight: '50.00', score: '4' }, { weight: '50.00', score: '5' }]
    const numberCriteria = [{ weight: '50.00', score: 4 }, { weight: '50.00', score: 5 }]
    expect(computeWeightedScore(textCriteria)).toBe(computeWeightedScore(numberCriteria))
  })

  it('returns no band for null, 99 or 501', () => {
    expect(findRatingBand(null)).toBeNull()
    expect(findRatingBand(99)).toBeNull()
    expect(findRatingBand(501)).toBeNull()
  })

  it('looks a label up and falls back to an empty text out of range', () => {
    expect(getRatingLabel(SCALE_LABELS, 1)).toBe('Poor')
    expect(getRatingLabel(SCALE_LABELS, 5)).toBe('Outstanding')
    expect(getRatingLabel(SCALE_LABELS, 6)).toBe('')
    expect(getRatingLabel(SCALE_LABELS, null)).toBe('')
  })

  it('parses a decimal into hundredths', () => {
    expect(toHundredths('3.75')).toBe(375)
  })
})
