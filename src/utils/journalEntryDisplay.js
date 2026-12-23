import {
  ACCOUNTING_PERIODS_ROUTE_NAME,
  BANK_DEPOSIT_DETAIL_ROUTE_NAME,
  CLOSEOUT_DETAIL_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME,
  GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME,
  PAYMENT_RECEIPT_ROUTE_NAME,
  PAYROLL_RUN_DETAIL_ROUTE_NAME,
  STATEMENT_OF_ACCOUNT_ROUTE_NAME,
} from '@/routeNames.js'
import { compareAccountCodes } from '@/utils/accountDisplay.js'
import { formatPesoFromCents, toCents } from '@/utils/moneyDisplay.js'

export const JOURNAL_STATUS_DRAFT = 'draft'
export const INACTIVE_SUFFIX = ' (inactive)'
export const JOURNAL_SOURCE_MANUAL = 'manual'
export const JOURNAL_SOURCE_ASSESSMENT = 'assessment'
export const JOURNAL_SOURCE_PAYMENT = 'payment'
export const JOURNAL_SOURCE_CLOSEOUT = 'cashier_closeout'
export const JOURNAL_SOURCE_BANK_DEPOSIT = 'bank_deposit'
export const JOURNAL_SOURCE_GOVERNMENT_COLLECTION = 'government_collection'
export const JOURNAL_SOURCE_GOVERNMENT_DISALLOWANCE = 'government_disallowance'
export const JOURNAL_SOURCE_DISBURSEMENT_VOUCHER = 'disbursement_voucher'
export const JOURNAL_SOURCE_PAYROLL_RUN = 'payroll_run'
export const JOURNAL_SOURCE_PAYROLL_PAYMENT = 'payroll_payment'
export const JOURNAL_SOURCE_YEAR_END_CLOSE = 'year_end_close'

// mirrors JournalEntry::SOURCE_LINK_GOVERNMENT_CLAIM
const SOURCE_LINK_GOVERNMENT_CLAIM = 'government_claim'

const BILLING_SOURCES = Object.freeze([
  JOURNAL_SOURCE_ASSESSMENT,
  JOURNAL_SOURCE_PAYMENT,
  JOURNAL_SOURCE_CLOSEOUT,
  JOURNAL_SOURCE_BANK_DEPOSIT,
  JOURNAL_SOURCE_GOVERNMENT_COLLECTION,
  JOURNAL_SOURCE_GOVERNMENT_DISALLOWANCE,
  JOURNAL_SOURCE_DISBURSEMENT_VOUCHER,
  JOURNAL_SOURCE_PAYROLL_RUN,
  JOURNAL_SOURCE_PAYROLL_PAYMENT,
])

export const JOURNAL_ENTRY_COLUMNS = Object.freeze(
  [
    { key: 'number', label: 'Number' },
    { key: 'entry_date', label: 'Date' },
    { key: 'description', label: 'Description' },
    { key: 'reference', label: 'Reference' },
    { key: 'source', label: 'Source' },
    { key: 'debit_total', label: 'Total' },
    { key: 'display_status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

export const JOURNAL_LINE_COLUMNS = Object.freeze(
  [
    { key: 'account', label: 'Account' },
    { key: 'memo', label: 'Memo' },
    { key: 'debit', label: 'Debit' },
    { key: 'credit', label: 'Credit' },
  ].map((column) => Object.freeze(column)),
)

export const JOURNAL_STATUS_CHIPS = Object.freeze({
  draft: Object.freeze({ label: 'Draft', colorClass: 'bg-neutral-soft text-neutral' }),
  posted: Object.freeze({ label: 'Posted', colorClass: 'bg-success-soft text-success' }),
  reversed: Object.freeze({ label: 'Reversed', colorClass: 'bg-danger-soft text-danger' }),
  reversal: Object.freeze({ label: 'Reversal', colorClass: 'bg-warning-soft text-warning' }),
})

const ACCENT_CHIP_CLASS = 'bg-accent-soft text-accent'

export const JOURNAL_SOURCE_CHIPS = Object.freeze({
  [JOURNAL_SOURCE_MANUAL]: Object.freeze({ label: 'Manual', colorClass: 'bg-neutral-soft text-neutral' }),
  [JOURNAL_SOURCE_ASSESSMENT]: Object.freeze({ label: 'Assessment', colorClass: ACCENT_CHIP_CLASS }),
  [JOURNAL_SOURCE_PAYMENT]: Object.freeze({ label: 'Payment', colorClass: ACCENT_CHIP_CLASS }),
  [JOURNAL_SOURCE_CLOSEOUT]: Object.freeze({ label: 'Day-end', colorClass: ACCENT_CHIP_CLASS }),
  [JOURNAL_SOURCE_BANK_DEPOSIT]: Object.freeze({ label: 'Deposit', colorClass: ACCENT_CHIP_CLASS }),
  [JOURNAL_SOURCE_GOVERNMENT_COLLECTION]: Object.freeze({ label: 'Gov. collection', colorClass: ACCENT_CHIP_CLASS }),
  [JOURNAL_SOURCE_GOVERNMENT_DISALLOWANCE]: Object.freeze({ label: 'Gov. disallowance', colorClass: ACCENT_CHIP_CLASS }),
  [JOURNAL_SOURCE_DISBURSEMENT_VOUCHER]: Object.freeze({ label: 'Disbursement', colorClass: ACCENT_CHIP_CLASS }),
  [JOURNAL_SOURCE_PAYROLL_RUN]: Object.freeze({ label: 'Payroll', colorClass: ACCENT_CHIP_CLASS }),
  [JOURNAL_SOURCE_PAYROLL_PAYMENT]: Object.freeze({ label: 'Payroll payment', colorClass: ACCENT_CHIP_CLASS }),
  [JOURNAL_SOURCE_YEAR_END_CLOSE]: Object.freeze({ label: 'Year-end close', colorClass: ACCENT_CHIP_CLASS }),
})

const SOURCE_LINK_TARGETS = Object.freeze({
  [JOURNAL_SOURCE_ASSESSMENT]: Object.freeze({
    label: 'Open statement of account',
    routeName: STATEMENT_OF_ACCOUNT_ROUTE_NAME,
    paramKey: 'assessmentId',
  }),
  [JOURNAL_SOURCE_PAYMENT]: Object.freeze({
    label: 'Open receipt',
    routeName: PAYMENT_RECEIPT_ROUTE_NAME,
    paramKey: 'paymentId',
  }),
  [JOURNAL_SOURCE_CLOSEOUT]: Object.freeze({
    label: 'Open day-end',
    routeName: CLOSEOUT_DETAIL_ROUTE_NAME,
    paramKey: 'closeoutId',
  }),
  [JOURNAL_SOURCE_BANK_DEPOSIT]: Object.freeze({
    label: 'Open deposit',
    routeName: BANK_DEPOSIT_DETAIL_ROUTE_NAME,
    paramKey: 'depositId',
  }),
  [SOURCE_LINK_GOVERNMENT_CLAIM]: Object.freeze({
    label: 'Open claim',
    routeName: GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME,
    paramKey: 'claimId',
  }),
  [JOURNAL_SOURCE_DISBURSEMENT_VOUCHER]: Object.freeze({
    label: 'Open voucher',
    routeName: DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME,
    paramKey: 'voucherId',
  }),
  // be sends source_link type payroll_run for both payroll sources
  [JOURNAL_SOURCE_PAYROLL_RUN]: Object.freeze({
    label: 'Open payroll run',
    routeName: PAYROLL_RUN_DETAIL_ROUTE_NAME,
    paramKey: 'runId',
  }),
  [JOURNAL_SOURCE_YEAR_END_CLOSE]: Object.freeze({
    label: 'Open accounting periods',
    routeName: ACCOUNTING_PERIODS_ROUTE_NAME,
    queryKey: 'year',
  }),
})

const REVERSAL_OF_LABEL = 'Reversal of'
const REVERSED_BY_LABEL = 'Reversed by'

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function formatJournalNumber(journalEntry) {
  const entryNumber = journalEntry?.number
  if (typeof entryNumber === 'string' && entryNumber !== '') return entryNumber
  return `Draft #${journalEntry?.id}`
}

export function getJournalStatusChip(displayStatus) {
  if (typeof displayStatus !== 'string') return null
  return Object.hasOwn(JOURNAL_STATUS_CHIPS, displayStatus) ? JOURNAL_STATUS_CHIPS[displayStatus] : null
}

export function getJournalSourceChip(source) {
  if (typeof source !== 'string') return null
  return Object.hasOwn(JOURNAL_SOURCE_CHIPS, source) ? JOURNAL_SOURCE_CHIPS[source] : null
}

export function isBillingEntry(journalEntry) {
  return BILLING_SOURCES.includes(journalEntry?.source)
}

export function isSystemEntry(journalEntry) {
  return isBillingEntry(journalEntry) || journalEntry?.source === JOURNAL_SOURCE_YEAR_END_CLOSE
}

export function isJournalDraft(journalEntry) {
  return journalEntry?.status === JOURNAL_STATUS_DRAFT
}

export function canEditJournalDraft(journalEntry) {
  return isJournalDraft(journalEntry) && !isSystemEntry(journalEntry)
}

export function canReverseJournalEntry(journalEntry) {
  return journalEntry?.can_reverse === true && !isSystemEntry(journalEntry)
}

export function buildSourceLinkTarget(journalEntry) {
  const sourceLink = journalEntry?.source_link
  if (!isRecordObject(sourceLink)) return null
  if (!Object.hasOwn(SOURCE_LINK_TARGETS, sourceLink.type)) return null
  const { label, routeName, paramKey, queryKey } = SOURCE_LINK_TARGETS[sourceLink.type]
  if (queryKey) return { label, to: { name: routeName, query: { [queryKey]: String(sourceLink.id) } } }
  return { label, to: { name: routeName, params: { [paramKey]: sourceLink.id } } }
}

function buildLink(linkLabel, linkedEntry) {
  return { label: linkLabel, entryId: linkedEntry.id, number: linkedEntry.number }
}

export function buildJournalLinks(journalEntry) {
  const journalLinks = []
  if (isRecordObject(journalEntry?.reversal_of)) journalLinks.push(buildLink(REVERSAL_OF_LABEL, journalEntry.reversal_of))
  if (isRecordObject(journalEntry?.reversed_by)) journalLinks.push(buildLink(REVERSED_BY_LABEL, journalEntry.reversed_by))
  return journalLinks
}

export function buildServerTotals(journalEntry) {
  const debitCents = toCents(journalEntry?.debit_total) ?? 0
  const creditCents = toCents(journalEntry?.credit_total) ?? 0
  return { debitCents, creditCents, differenceCents: debitCents - creditCents }
}

export function formatAccountLabel(account) {
  return `${account?.code ?? ''} ${account?.name ?? ''}`.trim()
}

export function listAccountOptions(accounts) {
  if (!Array.isArray(accounts)) return []
  return [...accounts].sort(compareAccountCodes).map((account) => ({
    value: String(account.id),
    label: formatAccountLabel(account) + (account.is_active === false ? INACTIVE_SUFFIX : ''),
  }))
}

export function buildDeleteDraftMessage(journalEntry) {
  return `Delete ${formatJournalNumber(journalEntry)}? This cannot be undone.`
}

export function buildPostConfirmMessage(lineTotals) {
  const totalText = formatPesoFromCents(lineTotals?.debitCents)
  return `Post this entry for ${totalText}? Posted entries cannot be edited or deleted, only reversed.`
}
