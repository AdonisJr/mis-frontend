import { EMPLOYEE_STATUS_OPTIONS } from '@/utils/employeeSearch.js'
import { FIRST_PAGE, applyPageChange, normalizeSearchText } from '@/utils/studentSearch.js'
import { pickOptionValue } from '@/utils/subjectSearch.js'

const PAGE_PARAM = 'page'
const SEARCH_PARAM = 'search'
const STATUS_PARAM = 'status'

export function createPayeeFilters() {
  return { search: '', status: '', page: FIRST_PAGE }
}

export function buildPayeeListParams(payeeFilters) {
  // applyPageChange returns its input unchanged for an invalid page, so the page falls back to 1
  const listPage = applyPageChange({ page: FIRST_PAGE }, payeeFilters?.page).page
  const payeeListParams = { [PAGE_PARAM]: listPage }
  const normalizedSearch = normalizeSearchText(payeeFilters?.search)
  const statusFilter = pickOptionValue(EMPLOYEE_STATUS_OPTIONS, payeeFilters?.status)
  if (normalizedSearch !== '') payeeListParams[SEARCH_PARAM] = normalizedSearch
  if (statusFilter !== '') payeeListParams[STATUS_PARAM] = statusFilter
  return payeeListParams
}

export function applyPayeeSearchChange(payeeFilters, nextSearch) {
  return { ...payeeFilters, search: normalizeSearchText(nextSearch), page: FIRST_PAGE }
}

export function applyPayeeStatusChange(payeeFilters, nextStatus) {
  return { ...payeeFilters, status: pickOptionValue(EMPLOYEE_STATUS_OPTIONS, nextStatus), page: FIRST_PAGE }
}
