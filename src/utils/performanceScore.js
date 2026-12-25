import { formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'

export const SCORE_VALUES = Object.freeze(['1', '2', '3', '4', '5'])
export const WEIGHT_TOTAL_HUNDREDTHS = 10000
// mirrors be PerformanceScoreCalculator::BAND_FLOORS
export const BAND_FLOORS = Object.freeze([150, 250, 350, 450])
const SCORE_MIN_HUNDREDTHS = 100
const SCORE_MAX_HUNDREDTHS = 500
const HALF_UP_OFFSET = 50
const HUNDREDTHS_PER_POINT = 100
const NO_SCORE_TEXT = '—'

// hundredths reuse the cents parser: both are 2-decimal fixed point
export function toHundredths(decimalValue) {
  return toCents(decimalValue)
}

export function computeWeightTotal(weightValues) {
  if (!Array.isArray(weightValues)) return null
  const weightList = weightValues.map(toHundredths)
  if (weightList.some((weightHundredths) => weightHundredths === null)) return null
  return weightList.reduce((totalHundredths, weightHundredths) => totalHundredths + weightHundredths, 0)
}

function toScoreNumber(scoreValue) {
  const scoreText = String(scoreValue ?? '')
  if (!SCORE_VALUES.includes(scoreText)) return null
  return Number(scoreText)
}

function toWeightedPoints(scoredCriterion) {
  const scoreNumber = toScoreNumber(scoredCriterion?.score)
  const weightHundredths = toHundredths(scoredCriterion?.weight)
  if (scoreNumber === null || weightHundredths === null) return null
  return scoreNumber * weightHundredths
}

export function computeWeightedScore(scoredCriteria) {
  if (!Array.isArray(scoredCriteria) || scoredCriteria.length === 0) return null
  const weightedPoints = scoredCriteria.map(toWeightedPoints)
  if (weightedPoints.some((pointTotal) => pointTotal === null)) return null
  const weightTotal = computeWeightTotal(scoredCriteria.map((scoredCriterion) => scoredCriterion.weight))
  if (weightTotal !== WEIGHT_TOTAL_HUNDREDTHS) return null
  const pointSum = weightedPoints.reduce((runningTotal, pointTotal) => runningTotal + pointTotal, 0)
  return Math.floor((pointSum + HALF_UP_OFFSET) / HUNDREDTHS_PER_POINT)
}

export function findRatingBand(scoreHundredths) {
  if (!Number.isInteger(scoreHundredths)) return null
  if (scoreHundredths < SCORE_MIN_HUNDREDTHS || scoreHundredths > SCORE_MAX_HUNDREDTHS) return null
  return BAND_FLOORS.filter((bandFloor) => bandFloor <= scoreHundredths).length + 1
}

export function getRatingLabel(scaleLabels, ratingBand) {
  if (!Array.isArray(scaleLabels) || !Number.isInteger(ratingBand)) return ''
  return scaleLabels[ratingBand - 1] ?? ''
}

export function formatScoreText(scoreHundredths) {
  const scoreText = formatCentsAsAmount(scoreHundredths)
  return scoreText === '' ? NO_SCORE_TEXT : scoreText
}
