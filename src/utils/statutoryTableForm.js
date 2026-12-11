import {
  BIR_FREQUENCY_OPTIONS,
  CONTRIBUTION_KEYS,
  CONTRIBUTION_TIMING_OPTIONS,
  OPEN_MONEY_KIND,
  PERCENT_KIND,
  PREVIEW_FREQUENCY_OPTIONS,
  ROW_COLUMNS_BY_AGENCY,
} from '@/utils/statutoryTableDisplay.js'
import { formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'

// mirrors mis-backend StoreJournalEntryRequest::AMOUNT_MAX 999999999.99
export const STATUTORY_AMOUNT_MAX_CENTS = 99999999999
export const PERCENT_MAX_HUNDREDTHS = 10000
export const SOURCE_CIRCULAR_MAX_LENGTH = 255
export const ROWS_MAX_COUNT = 200
export const BRACKET_STEP_CENTS = 1
export const BRACKET_GROUP_KEY = 'brackets'
export const DEFAULT_TIMING = 'second'
export const SINGLE_ROW_AGENCIES = Object.freeze(['philhealth', 'pagibig'])
export const BRACKET_AGENCIES = Object.freeze(['sss', 'bir_withholding'])

const BIR_AGENCY = 'bir_withholding'
const PERCENT_INPUT_PATTERN = /^(\d{1,3})(?:\.(\d{1,2}))?$/
const ROW_ERROR_KEY_PATTERN = /^rows\.(\d+)\.(.+)$/
const HUNDREDTHS_PER_UNIT = 100
const ROWS_ERROR_KEY = 'rows'

export const ROW_GROUP_KEYS_BY_AGENCY = Object.freeze({
  sss: Object.freeze([BRACKET_GROUP_KEY]),
  philhealth: Object.freeze([BRACKET_GROUP_KEY]),
  pagibig: Object.freeze([BRACKET_GROUP_KEY]),
  bir_withholding: Object.freeze(BIR_FREQUENCY_OPTIONS.map((frequencyOption) => frequencyOption.value)),
})

export const REQUIRED_MESSAGE = 'This field is required.'
export const DATE_INVALID_MESSAGE = 'Enter a valid date.'
export const EFFECTIVE_TO_ORDER_MESSAGE = 'The end date cannot be before the start date.'
export const AMOUNT_INVALID_MESSAGE = 'Enter an amount from 0.00 to 999,999,999.99.'
export const PERCENT_INVALID_MESSAGE = 'Enter a percent from 0 to 100 with up to 2 decimals.'
export const FIRST_BRACKET_MESSAGE = 'The first bracket must start at 0.00.'
export const BRACKET_GAP_MESSAGE = 'Each bracket must start one centavo after the previous bracket ends.'
export const RANGE_ORDER_MESSAGE = 'To cannot be below From.'
export const OPEN_BRACKET_MESSAGE = 'Only the last bracket may have no upper limit.'
export const LAST_BRACKET_MESSAGE = 'The last bracket must have no upper limit.'
export const MISSING_FREQUENCY_MESSAGE = 'Every pay frequency needs at least one bracket.'
export const EXCESS_OVER_MESSAGE = 'The excess-over amount cannot be above the bracket start.'
export const CEILING_MESSAGE = 'The income ceiling must be greater than the income floor.'
export const FUND_SALARY_MESSAGE = 'The maximum fund salary must be greater than the low salary ceiling.'
export const ROWS_COUNT_MESSAGE = 'Keep between 1 and 200 rows.'
export const SALARY_INVALID_MESSAGE = 'Enter a salary above 0.00.'
export const OPTION_INVALID_MESSAGE = 'Choose an option from the list.'
export const SOURCE_CIRCULAR_LENGTH_MESSAGE = `The source circular must be at most ${SOURCE_CIRCULAR_MAX_LENGTH} characters.`

function toTrimmedText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toCellText(apiValue) {
  if (apiValue === null || apiValue === undefined) return ''
  return String(apiValue)
}

function isBlank(fieldValue) {
  return toTrimmedText(fieldValue) === ''
}

function addFirstError(errors, errorKey, message) {
  if (errors[errorKey]) return
  errors[errorKey] = [message]
}

function mergeFirstErrors(baseErrors, extraErrors) {
  const mergedErrors = { ...baseErrors }
  Object.entries(extraErrors).forEach(([errorKey, messages]) => addFirstError(mergedErrors, errorKey, messages[0]))
  return mergedErrors
}

function toMoneyCents(amountText) {
  const cents = toCents(amountText)
  if (cents === null || cents > STATUTORY_AMOUNT_MAX_CENTS) return null
  return cents
}

export function toPercentHundredths(percentText) {
  const percentMatch = PERCENT_INPUT_PATTERN.exec(toTrimmedText(percentText))
  if (percentMatch === null) return null
  const fractionText = (percentMatch[2] ?? '').padEnd(2, '0')
  const hundredths = Number(percentMatch[1]) * HUNDREDTHS_PER_UNIT + Number(fractionText)
  return hundredths > PERCENT_MAX_HUNDREDTHS ? null : hundredths
}

export function normalizePercentText(percentText) {
  const hundredths = toPercentHundredths(percentText)
  if (hundredths === null) return null
  const wholeText = String(Math.floor(hundredths / HUNDREDTHS_PER_UNIT))
  return `${wholeText}.${String(hundredths % HUNDREDTHS_PER_UNIT).padStart(2, '0')}`
}

export function createEmptyRow(columns) {
  return Object.fromEntries(columns.map((column) => [column.key, '']))
}

export function appendStatutoryRow(groupRows, columns) {
  return [...groupRows, createEmptyRow(columns)]
}

export function removeStatutoryRowAt(groupRows, rowIndex) {
  if (groupRows.length <= 1) return [...groupRows]
  return groupRows.filter((_row, index) => index !== rowIndex)
}

function buildRowFromApi(apiRow, columns) {
  return Object.fromEntries(columns.map((column) => [column.key, toCellText(apiRow?.[column.key])]))
}

export function buildFormFromVersion(version) {
  const agency = version?.agency
  const columns = ROW_COLUMNS_BY_AGENCY[agency] ?? []
  const groupKeys = ROW_GROUP_KEYS_BY_AGENCY[agency] ?? [BRACKET_GROUP_KEY]
  const apiRows = Array.isArray(version?.rows) ? version.rows : []
  const rowGroups = Object.fromEntries(
    groupKeys.map((groupKey) => {
      const groupApiRows = agency === BIR_AGENCY ? apiRows.filter((apiRow) => apiRow.frequency === groupKey) : apiRows
      return [groupKey, groupApiRows.map((apiRow) => buildRowFromApi(apiRow, columns))]
    }),
  )
  return {
    agency,
    effective_from: toCellText(version?.effective_from),
    effective_to: toCellText(version?.effective_to),
    source_circular: toCellText(version?.source_circular),
    row_groups: rowGroups,
  }
}

export function getGroupRowOffset(versionForm, groupKey) {
  const groupKeys = ROW_GROUP_KEYS_BY_AGENCY[versionForm.agency] ?? []
  return groupKeys
    .slice(0, Math.max(groupKeys.indexOf(groupKey), 0))
    .reduce((rowCount, previousKey) => rowCount + (versionForm.row_groups[previousKey]?.length ?? 0), 0)
}

function findCellError(cellText, kind) {
  if (kind === OPEN_MONEY_KIND && isBlank(cellText)) return ''
  if (isBlank(cellText)) return REQUIRED_MESSAGE
  if (kind === PERCENT_KIND) return toPercentHundredths(cellText) === null ? PERCENT_INVALID_MESSAGE : ''
  return toMoneyCents(cellText) === null ? AMOUNT_INVALID_MESSAGE : ''
}

function findOneRowCellErrors(row, rowIndex, columns) {
  const rowErrors = {}
  columns.forEach((column) => {
    const message = findCellError(row[column.key], column.kind)
    if (message) rowErrors[`rows.${rowIndex}.${column.key}`] = [message]
  })
  return rowErrors
}

function findRowCellErrors(groupRows, columns) {
  return groupRows.reduce(
    (cellErrors, row, rowIndex) => ({ ...cellErrors, ...findOneRowCellErrors(row, rowIndex, columns) }),
    {},
  )
}

function readRangeTo(row) {
  if (isBlank(row.range_to)) return { isOpen: true, cents: null }
  return { isOpen: false, cents: toMoneyCents(row.range_to) }
}

function findRangeFromError(groupRows, rowIndex) {
  const fromCents = toMoneyCents(groupRows[rowIndex].range_from)
  if (fromCents === null) return ''
  if (rowIndex === 0) return fromCents === 0 ? '' : FIRST_BRACKET_MESSAGE
  const previousTo = readRangeTo(groupRows[rowIndex - 1]).cents
  if (previousTo === null) return ''
  return fromCents === previousTo + BRACKET_STEP_CENTS ? '' : BRACKET_GAP_MESSAGE
}

function findRangeToError(groupRows, rowIndex) {
  const isLastRow = rowIndex === groupRows.length - 1
  const rangeTo = readRangeTo(groupRows[rowIndex])
  if (rangeTo.isOpen) return isLastRow ? '' : OPEN_BRACKET_MESSAGE
  if (rangeTo.cents === null) return ''
  if (isLastRow) return LAST_BRACKET_MESSAGE
  const fromCents = toMoneyCents(groupRows[rowIndex].range_from)
  return fromCents !== null && rangeTo.cents < fromCents ? RANGE_ORDER_MESSAGE : ''
}

function findBracketOrderErrors(groupRows) {
  const orderErrors = {}
  groupRows.forEach((_row, rowIndex) => {
    const fromMessage = findRangeFromError(groupRows, rowIndex)
    const toMessage = findRangeToError(groupRows, rowIndex)
    if (fromMessage) orderErrors[`rows.${rowIndex}.range_from`] = [fromMessage]
    if (toMessage) orderErrors[`rows.${rowIndex}.range_to`] = [toMessage]
  })
  return orderErrors
}

function findExcessOverErrors(groupRows) {
  const excessErrors = {}
  groupRows.forEach((row, rowIndex) => {
    const excessCents = toMoneyCents(row.excess_over)
    const fromCents = toMoneyCents(row.range_from)
    if (excessCents === null || fromCents === null || excessCents <= fromCents) return
    excessErrors[`rows.${rowIndex}.excess_over`] = [EXCESS_OVER_MESSAGE]
  })
  return excessErrors
}

function findSingleRowErrors(groupRows, agency) {
  const singleRow = groupRows[0]
  if (!singleRow) return {}
  const [lowerKey, upperKey, message] =
    agency === 'philhealth'
      ? ['income_floor', 'income_ceiling', CEILING_MESSAGE]
      : ['low_salary_ceiling', 'max_fund_salary', FUND_SALARY_MESSAGE]
  const lowerCents = toMoneyCents(singleRow[lowerKey])
  const upperCents = toMoneyCents(singleRow[upperKey])
  if (lowerCents === null || upperCents === null || upperCents > lowerCents) return {}
  return { [`rows.0.${upperKey}`]: [message] }
}

function findGroupErrors(groupRows, agency) {
  if (groupRows.length === 0) return agency === BIR_AGENCY ? { [ROWS_ERROR_KEY]: [MISSING_FREQUENCY_MESSAGE] } : {}
  let groupErrors = findRowCellErrors(groupRows, ROW_COLUMNS_BY_AGENCY[agency])
  if (BRACKET_AGENCIES.includes(agency)) groupErrors = mergeFirstErrors(groupErrors, findBracketOrderErrors(groupRows))
  if (agency === BIR_AGENCY) groupErrors = mergeFirstErrors(groupErrors, findExcessOverErrors(groupRows))
  if (SINGLE_ROW_AGENCIES.includes(agency)) groupErrors = mergeFirstErrors(groupErrors, findSingleRowErrors(groupRows, agency))
  return groupErrors
}

export function offsetRowErrorKeys(groupErrors, offset) {
  return Object.fromEntries(
    Object.entries(groupErrors).map(([errorKey, messages]) => {
      const keyMatch = ROW_ERROR_KEY_PATTERN.exec(errorKey)
      if (keyMatch === null) return [errorKey, messages]
      return [`rows.${Number(keyMatch[1]) + offset}.${keyMatch[2]}`, messages]
    }),
  )
}

function findEffectiveToError(versionForm) {
  if (isBlank(versionForm.effective_to)) return ''
  if (!isRealIsoDate(versionForm.effective_to)) return DATE_INVALID_MESSAGE
  const isFromValid = isRealIsoDate(versionForm.effective_from)
  return isFromValid && versionForm.effective_to < versionForm.effective_from ? EFFECTIVE_TO_ORDER_MESSAGE : ''
}

function findSourceCircularError(sourceCircular) {
  const circularText = toTrimmedText(sourceCircular)
  if (circularText === '') return REQUIRED_MESSAGE
  return circularText.length > SOURCE_CIRCULAR_MAX_LENGTH ? SOURCE_CIRCULAR_LENGTH_MESSAGE : ''
}

function findDateAndCircularErrors(headerForm) {
  const headerErrors = {}
  const effectiveFromText = toTrimmedText(headerForm.effective_from)
  if (effectiveFromText === '') headerErrors.effective_from = [REQUIRED_MESSAGE]
  else if (!isRealIsoDate(effectiveFromText)) headerErrors.effective_from = [DATE_INVALID_MESSAGE]
  const effectiveToMessage = findEffectiveToError(headerForm)
  if (effectiveToMessage) headerErrors.effective_to = [effectiveToMessage]
  const circularMessage = findSourceCircularError(headerForm.source_circular)
  if (circularMessage) headerErrors.source_circular = [circularMessage]
  return headerErrors
}

function countFormRows(versionForm) {
  return Object.values(versionForm.row_groups).reduce((rowCount, groupRows) => rowCount + groupRows.length, 0)
}

export function findHeaderErrors(versionForm) {
  const headerErrors = findDateAndCircularErrors(versionForm)
  const rowCount = countFormRows(versionForm)
  if (rowCount < 1 || rowCount > ROWS_MAX_COUNT) headerErrors[ROWS_ERROR_KEY] = [ROWS_COUNT_MESSAGE]
  return headerErrors
}

export function findVersionFormErrors(versionForm) {
  const groupKeys = ROW_GROUP_KEYS_BY_AGENCY[versionForm.agency] ?? []
  return groupKeys.reduce((formErrors, groupKey) => {
    const groupErrors = findGroupErrors(versionForm.row_groups[groupKey] ?? [], versionForm.agency)
    const offsetErrors = offsetRowErrorKeys(groupErrors, getGroupRowOffset(versionForm, groupKey))
    return mergeFirstErrors(formErrors, offsetErrors)
  }, findHeaderErrors(versionForm))
}

function buildCellPayload(cellText, kind) {
  if (kind === OPEN_MONEY_KIND && isBlank(cellText)) return null
  if (kind === PERCENT_KIND) return normalizePercentText(cellText)
  return formatCentsAsAmount(toMoneyCents(cellText))
}

function buildRowPayload(row, columns) {
  return Object.fromEntries(columns.map((column) => [column.key, buildCellPayload(row[column.key], column.kind)]))
}

function buildGroupPayload(versionForm, groupKey) {
  const columns = ROW_COLUMNS_BY_AGENCY[versionForm.agency]
  const isBir = versionForm.agency === BIR_AGENCY
  return (versionForm.row_groups[groupKey] ?? []).map((row) => {
    const rowPayload = buildRowPayload(row, columns)
    return isBir ? { frequency: groupKey, ...rowPayload } : rowPayload
  })
}

export function buildVersionPayload(versionForm) {
  const groupKeys = ROW_GROUP_KEYS_BY_AGENCY[versionForm.agency] ?? []
  return {
    effective_from: toTrimmedText(versionForm.effective_from),
    effective_to: isBlank(versionForm.effective_to) ? null : toTrimmedText(versionForm.effective_to),
    source_circular: toTrimmedText(versionForm.source_circular),
    rows: groupKeys.flatMap((groupKey) => buildGroupPayload(versionForm, groupKey)),
  }
}

export function createCopyForm(sourceVersion) {
  return { effective_from: '', effective_to: '', source_circular: sourceVersion?.source_circular ?? '' }
}

export function findCopyFormErrors(copyForm) {
  return findDateAndCircularErrors(copyForm)
}

export function buildCopyPayload(sourceVersion, copyForm) {
  return {
    copy_from_version_id: sourceVersion.id,
    effective_from: toTrimmedText(copyForm.effective_from),
    effective_to: isBlank(copyForm.effective_to) ? null : toTrimmedText(copyForm.effective_to),
    source_circular: toTrimmedText(copyForm.source_circular),
  }
}

export function createPreviewForm(todayIso) {
  return { monthly_basic_salary: '', pay_date: todayIso, frequency: PREVIEW_FREQUENCY_OPTIONS[0].value }
}

export function findPreviewErrors(previewForm) {
  const previewErrors = {}
  const salaryCents = toMoneyCents(previewForm.monthly_basic_salary)
  if (salaryCents === null || salaryCents === 0) previewErrors.monthly_basic_salary = [SALARY_INVALID_MESSAGE]
  if (!isRealIsoDate(toTrimmedText(previewForm.pay_date))) previewErrors.pay_date = [DATE_INVALID_MESSAGE]
  const isFrequencyKnown = PREVIEW_FREQUENCY_OPTIONS.some((option) => option.value === previewForm.frequency)
  if (!isFrequencyKnown) previewErrors.frequency = [OPTION_INVALID_MESSAGE]
  return previewErrors
}

export function buildPreviewPayload(previewForm) {
  return {
    monthly_basic_salary: formatCentsAsAmount(toMoneyCents(previewForm.monthly_basic_salary)),
    pay_date: toTrimmedText(previewForm.pay_date),
    frequency: previewForm.frequency,
  }
}

export function buildTimingForm(contributionTimings) {
  const timingList = Array.isArray(contributionTimings) ? contributionTimings : []
  return Object.fromEntries(
    CONTRIBUTION_KEYS.map((contributionKey) => {
      const timingEntry = timingList.find((timing) => timing.contribution === contributionKey)
      return [contributionKey, timingEntry?.timing ?? DEFAULT_TIMING]
    }),
  )
}

export function findTimingErrors(timingForm) {
  const timingErrors = {}
  CONTRIBUTION_KEYS.forEach((contributionKey) => {
    const isKnown = CONTRIBUTION_TIMING_OPTIONS.some((option) => option.value === timingForm[contributionKey])
    if (!isKnown) timingErrors[contributionKey] = [OPTION_INVALID_MESSAGE]
  })
  return timingErrors
}

export function buildTimingPayload(timingForm) {
  return { sss: timingForm.sss, philhealth: timingForm.philhealth, pagibig: timingForm.pagibig }
}

