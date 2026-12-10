import { EMPLOYEE_STATUS_OPTIONS } from '@/utils/employeeSearch.js'
import { FIRST_PAGE, applyPageChange, normalizeSearchText } from '@/utils/studentSearch.js'

const PAGE_PARAM = 'page'
const SEARCH_PARAM = 'search'
const STATUS_PARAM = 'status'

function pickKnownStatus(statusValue) {
  return EMPLOYEE_STATUS_OPTIONS.some((option) => option.value === statusValue) ? statusValue : ''
}

export function createRequirementTypeFilters() {
  return { search: '', status: '', page: FIRST_PAGE }
}

export function buildRequirementTypeListParams(requirementTypeFilters) {
  // applyPageChange returns its input unchanged for an invalid page, so the page falls back to 1
  const listParams = { [PAGE_PARAM]: applyPageChange({ page: FIRST_PAGE }, requirementTypeFilters?.page).page }
  const normalizedSearch = normalizeSearchText(requirementTypeFilters?.search)
  const statusFilter = pickKnownStatus(requirementTypeFilters?.status)
  if (normalizedSearch !== '') listParams[SEARCH_PARAM] = normalizedSearch
  if (statusFilter !== '') listParams[STATUS_PARAM] = statusFilter
  return listParams
}

export function applyRequirementTypeStatusChange(requirementTypeFilters, nextStatus) {
  return { ...requirementTypeFilters, status: pickKnownStatus(nextStatus), page: FIRST_PAGE }
}
