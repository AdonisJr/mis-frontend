import { VOUCHER_METHOD_OPTIONS, VOUCHER_STATUS_OPTIONS } from '@/utils/disbursementVoucherDisplay.js'
import { findJournalDateRangeError } from '@/utils/journalEntrySearch.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { FIRST_PAGE, applyPageChange } from '@/utils/studentSearch.js'
import { pickOptionValue } from '@/utils/subjectSearch.js'

const FILTER_KEYS = Object.freeze(['status', 'payeeId', 'dateFrom', 'dateTo', 'paymentMethod'])

export function createVoucherFilters() {
  return { status: '', payeeId: '', dateFrom: '', dateTo: '', paymentMethod: '', page: FIRST_PAGE }
}

function buildOptionalParams(voucherFilters) {
  const optionalParams = {}
  const statusFilter = pickOptionValue(VOUCHER_STATUS_OPTIONS, voucherFilters.status)
  const methodFilter = pickOptionValue(VOUCHER_METHOD_OPTIONS, voucherFilters.paymentMethod)
  const payeeId = toRecordId(voucherFilters.payeeId)
  if (statusFilter !== '') optionalParams.status = statusFilter
  if (methodFilter !== '') optionalParams.payment_method = methodFilter
  if (payeeId !== null) optionalParams.payee_id = payeeId
  if (voucherFilters.dateFrom) optionalParams.date_from = voucherFilters.dateFrom
  if (voucherFilters.dateTo) optionalParams.date_to = voucherFilters.dateTo
  return optionalParams
}

export function buildVoucherListParams(voucherFilters) {
  if (findJournalDateRangeError(voucherFilters) !== '') return null
  // applyPageChange returns its input unchanged for an invalid page, so the page falls back to 1
  const listPage = applyPageChange({ page: FIRST_PAGE }, voucherFilters?.page).page
  return { page: listPage, ...buildOptionalParams(voucherFilters) }
}

export function applyVoucherFilterChange(voucherFilters, filterChange) {
  if (!FILTER_KEYS.includes(filterChange?.key)) return voucherFilters
  return { ...voucherFilters, [filterChange.key]: String(filterChange.value ?? ''), page: FIRST_PAGE }
}
