import { GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { buildTieOutPanel } from '@/utils/arAgingDisplay.js'
import { CSV_LINE_BREAK, buildCsvText, formatCsvAmount } from '@/utils/csvExport.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatLedgerAmount, formatLedgerCell } from '@/utils/generalLedgerDisplay.js'
import { findAsOfError, formatParenthesizedAmount } from '@/utils/reportDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

// mirrors the server aging buckets
export const GOVERNMENT_AGING_BUCKET_KEYS = Object.freeze(['days_0_30', 'days_31_60', 'days_61_90', 'over_90'])
export const RECEIVABLES_TOTAL_KEYS = Object.freeze([
  'assessed_total',
  'claimed_total',
  'collected_total',
  'disallowed_total',
  'unclaimed_total',
  'open_total',
  'claim_difference_total',
  'outstanding_total',
])

const AMOUNT_LABELS = Object.freeze({
  assessed_total: 'Assessed',
  claimed_total: 'Claimed',
  collected_total: 'Collected',
  disallowed_total: 'Disallowed',
  unclaimed_total: 'Unclaimed',
  open_total: 'Open on claims',
  claim_difference_total: 'Claimed vs current',
  outstanding_total: 'Outstanding',
})

const KEY_COLUMNS = [
  { key: 'school_year', label: 'School year' },
  { key: 'program', label: 'Program' },
]
const TOTAL_AMOUNT_COLUMNS = RECEIVABLES_TOTAL_KEYS.map((totalKey) => ({ key: totalKey, label: AMOUNT_LABELS[totalKey] }))
const AGING_BUCKET_COLUMNS = [
  { key: 'days_0_30', label: '0–30' },
  { key: 'days_31_60', label: '31–60' },
  { key: 'days_61_90', label: '61–90' },
  { key: 'over_90', label: '90+' },
]
const AGING_LEAD_COLUMNS = [
  { key: 'claim_number', label: 'Claim no.' },
  ...KEY_COLUMNS,
  { key: 'submitted_on', label: 'Submitted' },
  { key: 'open_line_count', label: 'Open lines' },
]

function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze(column)))
}

export const RECEIVABLES_TOTAL_COLUMNS = freezeColumns([...KEY_COLUMNS, ...TOTAL_AMOUNT_COLUMNS])
export const RECEIVABLES_TOTAL_CSV_COLUMNS = RECEIVABLES_TOTAL_COLUMNS
export const GOVERNMENT_AGING_COLUMNS = freezeColumns([
  ...AGING_LEAD_COLUMNS,
  ...AGING_BUCKET_COLUMNS,
  { key: 'total', label: 'Total' },
])
export const GOVERNMENT_AGING_CSV_COLUMNS = GOVERNMENT_AGING_COLUMNS

export const NO_PROGRAM_LABEL = 'No program'
export const SUBLEDGER_TOTAL_LABEL = 'Subledger outstanding (all years and programs)'
export const NOT_MAPPED_MESSAGE = 'Receivable – Government is not mapped, so the GL balance cannot be compared.'

const TOTAL_ROW_LABEL = 'Total'
const AGING_AMOUNT_KEYS = [...GOVERNMENT_AGING_BUCKET_KEYS, 'total']

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function createGovernmentReceivablesFilters(todayIso) {
  return { asOf: todayIso, schoolYearId: '', programId: '' }
}

export function buildGovernmentReceivablesParams(receivablesFilters) {
  if (findAsOfError(receivablesFilters?.asOf) !== '') return null
  const receivablesParams = { as_of: receivablesFilters.asOf }
  const schoolYearId = toRecordId(receivablesFilters.schoolYearId)
  const programId = toRecordId(receivablesFilters.programId)
  if (schoolYearId !== null) receivablesParams.school_year_id = schoolYearId
  if (programId !== null) receivablesParams.discount_type_id = programId
  return receivablesParams
}

function buildAmountCells(totalsSource) {
  const amountCells = {}
  for (const totalKey of RECEIVABLES_TOTAL_KEYS) {
    amountCells[totalKey] = formatParenthesizedAmount(totalsSource?.[totalKey]).text
  }
  return amountCells
}

export function buildReceivablesTotalRows(report) {
  if (!isRecordObject(report) || !Array.isArray(report.rows)) return []
  return report.rows.map((totalRow, rowIndex) => ({
    key: `${rowIndex}-${totalRow.school_year?.id}-${totalRow.program?.id ?? 'none'}`,
    school_year: totalRow.school_year?.name ?? '',
    program: totalRow.program?.name ?? NO_PROGRAM_LABEL,
    ...buildAmountCells(totalRow),
    isDifferenceNegative: formatParenthesizedAmount(totalRow.claim_difference_total).isNegative,
  }))
}

export function buildReceivablesTotalsFooter(report) {
  return {
    ...buildAmountCells(report?.totals),
    isDifferenceNegative: formatParenthesizedAmount(report?.totals?.claim_difference_total).isNegative,
  }
}

function buildAgingAmountCells(agingSource) {
  const agingCells = {}
  for (const amountKey of AGING_AMOUNT_KEYS) agingCells[amountKey] = formatLedgerCell(agingSource?.[amountKey])
  return agingCells
}

export function buildGovernmentAgingRows(report) {
  if (!isRecordObject(report?.aging) || !Array.isArray(report.aging.rows)) return []
  return report.aging.rows.map((agingRow) => ({
    key: agingRow.claim_id,
    claimId: agingRow.claim_id,
    claim_number: agingRow.claim_number,
    school_year: agingRow.school_year?.name ?? '',
    program: agingRow.program?.name ?? NO_PROGRAM_LABEL,
    submitted_on: formatDisplayDate(agingRow.submitted_on),
    open_line_count: agingRow.open_line_count,
    ...buildAgingAmountCells(agingRow),
    total: formatLedgerAmount(agingRow.total),
  }))
}

export function buildGovernmentAgingFooter(report) {
  const footer = {}
  for (const amountKey of AGING_AMOUNT_KEYS) footer[amountKey] = formatLedgerAmount(report?.aging?.totals?.[amountKey])
  return footer
}

export function buildClaimDetailLink(agingRow) {
  return { name: GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME, params: { claimId: String(agingRow.claimId) } }
}

export function buildGovernmentTieOutPanel(tieOut) {
  if (!isRecordObject(tieOut)) return null
  const tieOutPanel = buildTieOutPanel({ ...tieOut, aging_total: tieOut.subledger_total })
  return {
    ...tieOutPanel,
    agingTotalLabel: SUBLEDGER_TOTAL_LABEL,
    message: tieOutPanel.isMapped ? '' : NOT_MAPPED_MESSAGE,
  }
}

function buildTotalCsvRow(totalRow) {
  const csvRow = {
    school_year: totalRow.school_year?.name,
    program: totalRow.program?.name ?? NO_PROGRAM_LABEL,
  }
  for (const totalKey of RECEIVABLES_TOTAL_KEYS) csvRow[totalKey] = formatCsvAmount(totalRow[totalKey])
  return csvRow
}

function buildTotalCsvFooter(totals) {
  const csvRow = { school_year: TOTAL_ROW_LABEL }
  for (const totalKey of RECEIVABLES_TOTAL_KEYS) csvRow[totalKey] = formatCsvAmount(totals?.[totalKey])
  return csvRow
}

function buildAgingCsvRow(agingRow) {
  const csvRow = {
    claim_number: agingRow.claim_number,
    school_year: agingRow.school_year?.name,
    program: agingRow.program?.name ?? NO_PROGRAM_LABEL,
    submitted_on: agingRow.submitted_on,
    open_line_count: agingRow.open_line_count,
  }
  for (const amountKey of AGING_AMOUNT_KEYS) csvRow[amountKey] = formatCsvAmount(agingRow[amountKey])
  return csvRow
}

function buildAgingCsvFooter(totals) {
  const csvRow = { claim_number: TOTAL_ROW_LABEL }
  for (const amountKey of AGING_AMOUNT_KEYS) csvRow[amountKey] = formatCsvAmount(totals?.[amountKey])
  return csvRow
}

export function buildGovernmentReceivablesCsv(report) {
  const totalRows = Array.isArray(report?.rows) ? report.rows : []
  const agingRows = Array.isArray(report?.aging?.rows) ? report.aging.rows : []
  const totalsCsv = buildCsvText(RECEIVABLES_TOTAL_CSV_COLUMNS, [
    ...totalRows.map(buildTotalCsvRow),
    buildTotalCsvFooter(report?.totals),
  ])
  const agingCsv = buildCsvText(GOVERNMENT_AGING_CSV_COLUMNS, [
    ...agingRows.map(buildAgingCsvRow),
    buildAgingCsvFooter(report?.aging?.totals),
  ])
  return totalsCsv + CSV_LINE_BREAK + CSV_LINE_BREAK + agingCsv
}
