import { findJournalDateRangeError } from '@/utils/journalEntrySearch.js'
import { PAYMENT_STATUS_OPTIONS } from '@/utils/paymentSearch.js'
import { FIRST_PAGE, normalizeSearchText } from '@/utils/studentSearch.js'
import { pickOptionValue } from '@/utils/subjectSearch.js'

function isValidPage(pageNumber) {
  return Number.isInteger(pageNumber) && pageNumber >= FIRST_PAGE
}

export function createBankDepositFilters() {
  return { dateFrom: '', dateTo: '', status: '', search: '', page: FIRST_PAGE }
}

function buildOptionalParams(depositFilters) {
  const optionalParams = {}
  const statusFilter = pickOptionValue(PAYMENT_STATUS_OPTIONS, depositFilters.status)
  const normalizedSearch = normalizeSearchText(depositFilters.search)
  if (depositFilters.dateFrom) optionalParams.date_from = depositFilters.dateFrom
  if (depositFilters.dateTo) optionalParams.date_to = depositFilters.dateTo
  if (statusFilter !== '') optionalParams.status = statusFilter
  if (normalizedSearch !== '') optionalParams.search = normalizedSearch
  return optionalParams
}

export function buildBankDepositListParams(depositFilters) {
  if (findJournalDateRangeError(depositFilters) !== '') return null
  const listPage = isValidPage(depositFilters.page) ? depositFilters.page : FIRST_PAGE
  return { page: listPage, ...buildOptionalParams(depositFilters) }
}

export function applyBankDepositDateFromChange(depositFilters, nextDate) {
  return { ...depositFilters, dateFrom: String(nextDate ?? ''), page: FIRST_PAGE }
}

export function applyBankDepositDateToChange(depositFilters, nextDate) {
  return { ...depositFilters, dateTo: String(nextDate ?? ''), page: FIRST_PAGE }
}

export function applyBankDepositStatusChange(depositFilters, nextStatus) {
  return { ...depositFilters, status: String(nextStatus ?? ''), page: FIRST_PAGE }
}

export function applyBankDepositSearchChange(depositFilters, nextSearch) {
  return { ...depositFilters, search: normalizeSearchText(nextSearch), page: FIRST_PAGE }
}
