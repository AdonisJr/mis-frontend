import { JOURNAL_AMOUNT_MAX_CENTS } from '@/utils/journalLineGrid.js'
import { formatPesoFromCents, toCents } from '@/utils/moneyDisplay.js'

const WITHHOLDING_DECIMALS_MESSAGE = 'Enter an amount with up to 2 decimals.'

function isBlankText(fieldValue) {
  return fieldValue === null || fieldValue === undefined || String(fieldValue).trim() === ''
}

function toLineCents(line) {
  const lineCents = toCents(line?.amount)
  if (lineCents === null || lineCents <= 0 || lineCents > JOURNAL_AMOUNT_MAX_CENTS) return 0
  return lineCents
}

function toWithholdingCents(withholdingText) {
  if (isBlankText(withholdingText)) return 0
  return toCents(withholdingText) ?? 0
}

export function computeVoucherTotals(lines, withholdingText) {
  const lineList = Array.isArray(lines) ? lines : []
  const grossCents = lineList.reduce((runningCents, line) => runningCents + toLineCents(line), 0)
  const withholdingCents = toWithholdingCents(withholdingText)
  return { grossCents, withholdingCents, netCents: grossCents - withholdingCents }
}

export function findWithholdingError(withholdingText, voucherTotals) {
  if (isBlankText(withholdingText)) return ''
  if (toCents(withholdingText) === null) return WITHHOLDING_DECIMALS_MESSAGE
  if (voucherTotals.withholdingCents === 0) return ''
  if (voucherTotals.withholdingCents < voucherTotals.grossCents) return ''
  return `Withholding must be less than the gross amount of ${formatPesoFromCents(voucherTotals.grossCents)}.`
}
