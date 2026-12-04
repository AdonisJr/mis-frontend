import {
  CLOSEOUT_STATUS_DRAFT,
  CLOSEOUT_STATUS_SUBMITTED,
  CLOSEOUT_STATUS_VERIFIED,
} from '@/utils/closeoutDisplay.js'
import { findJournalDateRangeError } from '@/utils/journalEntrySearch.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { FIRST_PAGE } from '@/utils/studentSearch.js'
import { pickOptionValue } from '@/utils/subjectSearch.js'

export const CLOSEOUT_STATUS_OPTIONS = Object.freeze(
  [
    { value: CLOSEOUT_STATUS_DRAFT, label: 'Draft' },
    { value: CLOSEOUT_STATUS_SUBMITTED, label: 'Submitted' },
    { value: CLOSEOUT_STATUS_VERIFIED, label: 'Verified' },
  ].map((statusOption) => Object.freeze(statusOption)),
)

function isValidPage(pageNumber) {
  return Number.isInteger(pageNumber) && pageNumber >= FIRST_PAGE
}

export function createCloseoutFilters() {
  return { dateFrom: '', dateTo: '', cashierId: '', status: CLOSEOUT_STATUS_SUBMITTED, page: FIRST_PAGE }
}

function buildOptionalParams(closeoutFilters) {
  const optionalParams = {}
  const cashierId = toRecordId(closeoutFilters.cashierId)
  const statusFilter = pickOptionValue(CLOSEOUT_STATUS_OPTIONS, closeoutFilters.status)
  if (closeoutFilters.dateFrom) optionalParams.date_from = closeoutFilters.dateFrom
  if (closeoutFilters.dateTo) optionalParams.date_to = closeoutFilters.dateTo
  if (cashierId !== null) optionalParams.cashier_id = cashierId
  if (statusFilter !== '') optionalParams.status = statusFilter
  return optionalParams
}

export function buildCloseoutListParams(closeoutFilters) {
  if (findJournalDateRangeError(closeoutFilters) !== '') return null
  const listPage = isValidPage(closeoutFilters.page) ? closeoutFilters.page : FIRST_PAGE
  return { page: listPage, ...buildOptionalParams(closeoutFilters) }
}

export function applyCloseoutDateFromChange(closeoutFilters, nextDate) {
  return { ...closeoutFilters, dateFrom: String(nextDate ?? ''), page: FIRST_PAGE }
}

export function applyCloseoutDateToChange(closeoutFilters, nextDate) {
  return { ...closeoutFilters, dateTo: String(nextDate ?? ''), page: FIRST_PAGE }
}

export function applyCloseoutCashierChange(closeoutFilters, nextCashierId) {
  return { ...closeoutFilters, cashierId: String(nextCashierId ?? ''), page: FIRST_PAGE }
}

export function applyCloseoutStatusChange(closeoutFilters, nextStatus) {
  return { ...closeoutFilters, status: String(nextStatus ?? ''), page: FIRST_PAGE }
}
