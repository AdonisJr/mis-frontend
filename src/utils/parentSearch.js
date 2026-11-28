import { FIRST_PAGE, applyPageChange, normalizeSearchText } from '@/utils/studentSearch.js'
import { MOBILE_ACCOUNT_STATUS_ACTIVE, MOBILE_ACCOUNT_STATUS_INACTIVE, MOBILE_ACCOUNT_STATUS_MUST_CHANGE } from '@/utils/mobileAccountDisplay.js'
import { isValidMobileNumber, normalizeMobileNumber } from '@/utils/parentForm.js'

const PAGE_PARAM = 'page'
const SEARCH_PARAM = 'search'
const STATUS_PARAM = 'status'

export const PARENT_STATUS_OPTIONS = Object.freeze([
  Object.freeze({ value: MOBILE_ACCOUNT_STATUS_ACTIVE, label: 'Active' }),
  Object.freeze({ value: MOBILE_ACCOUNT_STATUS_MUST_CHANGE, label: 'Must change password' }),
  Object.freeze({ value: MOBILE_ACCOUNT_STATUS_INACTIVE, label: 'Inactive' }),
])

export function createParentFilters() {
  return { search: '', status: '', page: FIRST_PAGE }
}

function toSearchParam(searchText) {
  const normalizedSearch = normalizeSearchText(searchText)
  const mobileNumber = normalizeMobileNumber(normalizedSearch)
  return isValidMobileNumber(mobileNumber) ? mobileNumber : normalizedSearch
}

export function buildParentListParams(parentFilters) {
  // applyPageChange returns its input unchanged for an invalid page, so the page falls back to 1
  const listPage = applyPageChange({ page: FIRST_PAGE }, parentFilters?.page).page
  const parentListParams = { [PAGE_PARAM]: listPage }
  const searchParam = toSearchParam(parentFilters?.search)
  const statusFilter = parentFilters?.status
  if (searchParam !== '') parentListParams[SEARCH_PARAM] = searchParam
  if (typeof statusFilter === 'string' && statusFilter !== '') parentListParams[STATUS_PARAM] = statusFilter
  return parentListParams
}
