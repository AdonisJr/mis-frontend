import { formatTimestampDate } from '@/utils/assessmentDisplay.js'
import { formatLedgerCell } from '@/utils/generalLedgerDisplay.js'
import { formatParenthesizedAmount } from '@/utils/reportDisplay.js'

export const YEAR_END_STATUS_CHIPS = Object.freeze({
  prepared: Object.freeze({ label: 'Prepared', colorClass: 'bg-warning-soft text-warning' }),
  posted: Object.freeze({ label: 'Posted', colorClass: 'bg-success-soft text-success' }),
  undone: Object.freeze({ label: 'Undone', colorClass: 'bg-neutral-soft text-neutral' }),
})

export const CLOSING_PREVIEW_COLUMNS = Object.freeze(
  [
    { key: 'account', label: 'Account' },
    { key: 'debit', label: 'Debit' },
    { key: 'credit', label: 'Credit' },
  ].map((column) => Object.freeze(column)),
)

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function getYearEndStatusChip(status) {
  if (typeof status !== 'string') return null
  return Object.hasOwn(YEAR_END_STATUS_CHIPS, status) ? YEAR_END_STATUS_CHIPS[status] : null
}

function buildTextItem(label, text) {
  return { label, text, entryLink: null }
}

function buildEntryItem(label, linkedEntry) {
  return { label, text: '', entryLink: { entryId: linkedEntry.id, number: linkedEntry.number } }
}

function buildPersonText(person, timestampText) {
  return `${person.name} · ${formatTimestampDate(timestampText)}`
}

export function buildYearEndSummary(yearEndClose) {
  if (!isRecordObject(yearEndClose)) return []
  const summaryItems = [buildTextItem('Prepared by', buildPersonText(yearEndClose.prepared_by, yearEndClose.prepared_at))]
  if (isRecordObject(yearEndClose.posted_by)) {
    summaryItems.push(buildTextItem('Posted by', buildPersonText(yearEndClose.posted_by, yearEndClose.posted_at)))
  }
  if (isRecordObject(yearEndClose.journal_entry)) summaryItems.push(buildEntryItem('Closing entry', yearEndClose.journal_entry))
  if (isRecordObject(yearEndClose.reversal_entry)) summaryItems.push(buildEntryItem('Reversal entry', yearEndClose.reversal_entry))
  if (isRecordObject(yearEndClose.undone_by)) {
    summaryItems.push(buildTextItem('Undone by', buildPersonText(yearEndClose.undone_by, yearEndClose.undone_at)))
  }
  if (yearEndClose.undo_reason) summaryItems.push(buildTextItem('Undo reason', yearEndClose.undo_reason))
  return summaryItems
}

function formatAccountText(account) {
  return `${account.code} ${account.name}`
}

function buildPreviewRow(previewLine, lineIndex) {
  return {
    key: `line-${lineIndex}`,
    accountText: formatAccountText(previewLine.account),
    debit: formatLedgerCell(previewLine.debit),
    credit: formatLedgerCell(previewLine.credit),
  }
}

export function buildClosingPreview(closingPreview) {
  if (!isRecordObject(closingPreview)) return null
  const retainedEarnings = closingPreview.retained_earnings_account
  return {
    rows: (closingPreview.lines ?? []).map(buildPreviewRow),
    netIncome: formatParenthesizedAmount(closingPreview.net_income),
    retainedEarningsText: isRecordObject(retainedEarnings) ? formatAccountText(retainedEarnings) : '',
    isMappingMissing: retainedEarnings === null,
  }
}

export function buildYearEndActions(accountingYear, isAdminViewer) {
  const yearEndClose = accountingYear?.year_end_close
  return {
    canPrepare: accountingYear?.can_prepare_year_end === true,
    canPost: yearEndClose?.can_post === true && isAdminViewer === true,
    canUndo: yearEndClose?.can_undo === true && isAdminViewer === true,
  }
}

export function buildYearEndStateText(accountingYear) {
  if (!isRecordObject(accountingYear) || isRecordObject(accountingYear.year_end_close)) return ''
  if (accountingYear.all_months_closed !== true) {
    return `Close all 12 months of ${accountingYear.year} to prepare the year-end close.`
  }
  return `All 12 months of ${accountingYear.year} are closed. The year-end close can be prepared.`
}

export function buildPrepareConfirmMessage(accountingYear) {
  return `Prepare the ${accountingYear?.year} year-end close? Another admin must post it.`
}

export function buildPostYearEndConfirmMessage(accountingYear) {
  const closingPreview = buildClosingPreview(accountingYear?.closing_preview)
  const netIncomeText = closingPreview?.netIncome.text ?? ''
  const retainedEarningsText = closingPreview?.retainedEarningsText ?? ''
  const year = accountingYear?.year
  return `Post the ${year} year-end close? Net income of ${netIncomeText} moves to ${retainedEarningsText} in one entry dated Dec 31, ${year}.`
}
