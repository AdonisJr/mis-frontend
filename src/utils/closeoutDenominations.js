import { formatPeso, formatPesoFromCents, sumCents } from '@/utils/moneyDisplay.js'

export const DENOMINATION_QUANTITY_MAX = 99999
export const QUANTITY_INVALID_MESSAGE = 'Enter a whole number from 0 to 99,999.'

const QUANTITY_PATTERN = /^\d+$/
const DENOMINATION_ERROR_PREFIX = 'denominations.'

// mirrors CashierCloseoutDenomination::DENOMINATIONS
export const DENOMINATIONS = Object.freeze(
  [
    { code: 'bill_1000', kind: 'bill', value: '1000.00', cents: 100000, label: '₱1,000', kindLabel: 'Bill' },
    { code: 'bill_500', kind: 'bill', value: '500.00', cents: 50000, label: '₱500', kindLabel: 'Bill' },
    { code: 'bill_200', kind: 'bill', value: '200.00', cents: 20000, label: '₱200', kindLabel: 'Bill' },
    { code: 'bill_100', kind: 'bill', value: '100.00', cents: 10000, label: '₱100', kindLabel: 'Bill' },
    { code: 'bill_50', kind: 'bill', value: '50.00', cents: 5000, label: '₱50', kindLabel: 'Bill' },
    { code: 'bill_20', kind: 'bill', value: '20.00', cents: 2000, label: '₱20', kindLabel: 'Bill' },
    { code: 'coin_20', kind: 'coin', value: '20.00', cents: 2000, label: '₱20', kindLabel: 'Coin' },
    { code: 'coin_10', kind: 'coin', value: '10.00', cents: 1000, label: '₱10', kindLabel: 'Coin' },
    { code: 'coin_5', kind: 'coin', value: '5.00', cents: 500, label: '₱5', kindLabel: 'Coin' },
    { code: 'coin_1', kind: 'coin', value: '1.00', cents: 100, label: '₱1', kindLabel: 'Coin' },
    { code: 'coin_0_25', kind: 'coin', value: '0.25', cents: 25, label: '₱0.25', kindLabel: 'Coin' },
  ].map((denomination) => Object.freeze(denomination)),
)

function findServerRow(denominationRows, code) {
  if (!Array.isArray(denominationRows)) return null
  return denominationRows.find((denominationRow) => denominationRow?.code === code) ?? null
}

export function createDenominationCounts(denominationRows) {
  const denominationCounts = {}
  for (const denomination of DENOMINATIONS) {
    const quantity = findServerRow(denominationRows, denomination.code)?.quantity
    denominationCounts[denomination.code] = Number.isInteger(quantity) && quantity > 0 ? String(quantity) : ''
  }
  return denominationCounts
}

export function toQuantity(quantityText) {
  const quantityValue = quantityText === null || quantityText === undefined ? '' : String(quantityText)
  if (quantityValue.trim() === '') return 0
  if (!QUANTITY_PATTERN.test(quantityValue)) return null
  const quantity = Number(quantityValue)
  return quantity <= DENOMINATION_QUANTITY_MAX ? quantity : null
}

export function computeLineCents(denomination, quantityText) {
  const quantity = toQuantity(quantityText)
  return quantity === null ? 0 : denomination.cents * quantity
}

export function computeCountedCashCents(denominationCounts) {
  const lineCents = DENOMINATIONS.map((denomination) => computeLineCents(denomination, denominationCounts?.[denomination.code]))
  return sumCents(lineCents) ?? 0
}

export function findDenominationErrors(denominationCounts) {
  const denominationErrors = {}
  for (const denomination of DENOMINATIONS) {
    if (toQuantity(denominationCounts?.[denomination.code]) !== null) continue
    denominationErrors[DENOMINATION_ERROR_PREFIX + denomination.code] = [QUANTITY_INVALID_MESSAGE]
  }
  return denominationErrors
}

export function buildDenominationPayload(denominationCounts) {
  const denominationPayload = {}
  for (const denomination of DENOMINATIONS) {
    denominationPayload[denomination.code] = toQuantity(denominationCounts?.[denomination.code]) ?? 0
  }
  return denominationPayload
}

function buildDenominationRow(denomination, serverRow) {
  const quantity = Number.isInteger(serverRow?.quantity) ? serverRow.quantity : 0
  const amountText = serverRow ? formatPeso(serverRow.amount) : formatPesoFromCents(0)
  return {
    code: denomination.code,
    label: denomination.label,
    kindLabel: denomination.kindLabel,
    quantity,
    amountText,
  }
}

export function buildDenominationRows(denominationRows) {
  return DENOMINATIONS.map((denomination) =>
    buildDenominationRow(denomination, findServerRow(denominationRows, denomination.code)),
  )
}
