import { formatPeso } from '@/utils/moneyDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const VERSION_STATUS_DRAFT = 'draft'
export const VERSION_STATUS_ACTIVE = 'active'
export const DEFAULT_AGENCY = 'sss'
export const MONEY_KIND = 'money'
export const OPEN_MONEY_KIND = 'open_money'
export const PERCENT_KIND = 'percent'

const OPEN_ENDED_LABEL = 'Open-ended'
const OPEN_BRACKET_LABEL = 'and above'
const PERCENT_PATTERN = /^\d{1,3}(\.\d{1,2})?$/
const ACTIVE_CHIP_CLASS = 'bg-success-soft text-success'
const DRAFT_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const TOTAL_ROW_KEY = 'total'

function freezeOptions(options) {
  return Object.freeze(options.map((option) => Object.freeze(option)))
}

// mirrors mis-backend StatutoryTableVersion::AGENCIES
export const STATUTORY_AGENCY_OPTIONS = freezeOptions([
  { value: 'sss', label: 'SSS' },
  { value: 'philhealth', label: 'PhilHealth' },
  { value: 'pagibig', label: 'Pag-IBIG' },
  { value: 'bir_withholding', label: 'BIR withholding' },
])

// mirrors mis-backend WithholdingTaxBracket::FREQUENCIES
export const BIR_FREQUENCY_OPTIONS = freezeOptions([
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'semi_monthly', label: 'Semi-monthly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'annual', label: 'Annual' },
])

// mirrors mis-backend StatutoryPreviewBuilder::FREQUENCIES (daily and weekly are not offered)
export const PREVIEW_FREQUENCY_OPTIONS = freezeOptions([
  { value: 'monthly', label: 'Monthly' },
  { value: 'semi_monthly', label: 'Semi-monthly' },
])

export const CONTRIBUTION_TIMING_OPTIONS = freezeOptions([
  { value: 'first', label: 'First cut-off' },
  { value: 'second', label: 'Second cut-off' },
  { value: 'split', label: 'Split across both' },
])

export const CONTRIBUTION_KEYS = Object.freeze(['sss', 'philhealth', 'pagibig'])

export const VERSION_LIST_COLUMNS = Object.freeze([
  { key: 'effective_from', label: 'Effective from' },
  { key: 'effective_to', label: 'Effective to' },
  { key: 'status', label: 'Status' },
  { key: 'source_circular', label: 'Source circular' },
])

export const PREVIEW_COLUMNS = Object.freeze([
  { key: 'label', label: 'Item' },
  { key: 'employee', label: 'Employee' },
  { key: 'employer', label: 'Employer' },
])

function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze(column)))
}

// mirrors the mis-backend row keys; `kind` drives client validation and display
export const ROW_COLUMNS_BY_AGENCY = Object.freeze({
  sss: freezeColumns([
    { key: 'range_from', label: 'From', kind: MONEY_KIND },
    { key: 'range_to', label: 'To', kind: OPEN_MONEY_KIND },
    { key: 'msc', label: 'MSC', kind: MONEY_KIND },
    { key: 'ee_share', label: 'EE share', kind: MONEY_KIND },
    { key: 'er_share', label: 'ER share', kind: MONEY_KIND },
    { key: 'ec', label: 'EC', kind: MONEY_KIND },
    { key: 'mpf_ee', label: 'MPF EE', kind: MONEY_KIND },
    { key: 'mpf_er', label: 'MPF ER', kind: MONEY_KIND },
  ]),
  philhealth: freezeColumns([
    { key: 'rate_percent', label: 'Rate %', kind: PERCENT_KIND },
    { key: 'income_floor', label: 'Income floor', kind: MONEY_KIND },
    { key: 'income_ceiling', label: 'Income ceiling', kind: MONEY_KIND },
  ]),
  pagibig: freezeColumns([
    { key: 'low_salary_ceiling', label: 'Low-salary ceiling', kind: MONEY_KIND },
    { key: 'ee_low_rate_percent', label: 'EE rate % (low)', kind: PERCENT_KIND },
    { key: 'ee_rate_percent', label: 'EE rate %', kind: PERCENT_KIND },
    { key: 'er_rate_percent', label: 'ER rate %', kind: PERCENT_KIND },
    { key: 'max_fund_salary', label: 'Max fund salary', kind: MONEY_KIND },
  ]),
  bir_withholding: freezeColumns([
    { key: 'range_from', label: 'From', kind: MONEY_KIND },
    { key: 'range_to', label: 'To', kind: OPEN_MONEY_KIND },
    { key: 'base_tax', label: 'Base tax', kind: MONEY_KIND },
    { key: 'rate_percent', label: 'Rate %', kind: PERCENT_KIND },
    { key: 'excess_over', label: 'Excess over', kind: MONEY_KIND },
  ]),
})

export function isStatutoryAgency(agencyValue) {
  return STATUTORY_AGENCY_OPTIONS.some((agencyOption) => agencyOption.value === agencyValue)
}

export function readAgencyQuery(queryValue) {
  return isStatutoryAgency(queryValue) ? queryValue : DEFAULT_AGENCY
}

export function getAgencyLabel(agency) {
  const agencyOption = STATUTORY_AGENCY_OPTIONS.find((option) => option.value === agency)
  return agencyOption?.label ?? NO_VALUE_LABEL
}

export function getVersionStatusChip(status) {
  if (status === VERSION_STATUS_ACTIVE) return { label: 'Active', colorClass: ACTIVE_CHIP_CLASS }
  return { label: 'Draft', colorClass: DRAFT_CHIP_CLASS }
}

export function formatEffectiveTo(effectiveTo) {
  return effectiveTo ? formatDisplayDate(effectiveTo) : OPEN_ENDED_LABEL
}

export function formatEffectivePeriod(version) {
  return `${formatDisplayDate(version?.effective_from)} – ${formatEffectiveTo(version?.effective_to)}`
}

export function formatPercent(percentText) {
  if (typeof percentText !== 'string' || !PERCENT_PATTERN.test(percentText)) return NO_VALUE_LABEL
  return `${percentText}%`
}

export function formatRowCell(row, column) {
  const cellValue = row?.[column?.key]
  if (column?.kind === PERCENT_KIND) return formatPercent(cellValue)
  if (column?.kind === OPEN_MONEY_KIND && (cellValue === null || cellValue === undefined)) return OPEN_BRACKET_LABEL
  return formatPeso(cellValue)
}

export function listGroupApiRows(version, groupKey) {
  const apiRows = Array.isArray(version?.rows) ? version.rows : []
  if (version?.agency !== 'bir_withholding') return apiRows
  return apiRows.filter((apiRow) => apiRow.frequency === groupKey)
}

function isPreviewObject(preview) {
  return preview !== null && typeof preview === 'object'
}

function buildPreviewRow(key, label, employeeValue, employerValue) {
  return { key, label, employee: employeeValue, employer: employerValue }
}

export function buildPreviewRows(preview) {
  if (!isPreviewObject(preview)) return []
  const { sss, philhealth, pagibig, withholding_tax: tax, totals } = preview
  return [
    buildPreviewRow('sss', 'SSS', formatPeso(sss?.ee_share), formatPeso(sss?.er_share)),
    buildPreviewRow('sss_mpf', 'SSS MPF', formatPeso(sss?.mpf_ee), formatPeso(sss?.mpf_er)),
    buildPreviewRow('sss_ec', 'SSS EC', NO_VALUE_LABEL, formatPeso(sss?.ec)),
    buildPreviewRow('philhealth', 'PhilHealth', formatPeso(philhealth?.ee_share), formatPeso(philhealth?.er_share)),
    buildPreviewRow('pagibig', 'Pag-IBIG', formatPeso(pagibig?.ee_share), formatPeso(pagibig?.er_share)),
    buildPreviewRow('withholding_tax', 'Withholding tax', formatPeso(tax?.tax), NO_VALUE_LABEL),
    buildPreviewRow(TOTAL_ROW_KEY, 'Total', formatPeso(totals?.ee_total), formatPeso(totals?.er_total)),
  ]
}

function getPreviewFrequencyLabel(frequency) {
  const frequencyOption = PREVIEW_FREQUENCY_OPTIONS.find((option) => option.value === frequency)
  return (frequencyOption?.label ?? NO_VALUE_LABEL).toLowerCase()
}

export function buildPreviewNotes(preview) {
  if (!isPreviewObject(preview)) return []
  const { sss, philhealth, pagibig, withholding_tax: tax } = preview
  return [
    `SSS MSC ${formatPeso(sss?.msc)}`,
    `PhilHealth basis ${formatPeso(philhealth?.basis)}, premium ${formatPeso(philhealth?.premium)}`,
    `Pag-IBIG basis ${formatPeso(pagibig?.basis)}`,
    `Taxable per ${getPreviewFrequencyLabel(tax?.frequency)} pay ${formatPeso(tax?.taxable_compensation)}`,
  ]
}

export function buildActivateVersionMessage(version) {
  const agencyLabel = getAgencyLabel(version?.agency)
  return `Activate the ${agencyLabel} table effective ${formatEffectivePeriod(version)}? The current active version will end the day before, and active versions cannot be edited or deleted.`
}

export function buildDeleteVersionMessage(version) {
  return `Delete the draft ${getAgencyLabel(version?.agency)} table effective ${formatEffectivePeriod(version)}?`
}
