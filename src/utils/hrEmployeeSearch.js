import { EMPLOYMENT_STATUS_OPTIONS, EMPLOYMENT_TYPE_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'
import { FIRST_PAGE, applyPageChange, normalizeSearchText } from '@/utils/studentSearch.js'
import { pickOptionValue } from '@/utils/subjectSearch.js'

const PAGE_PARAM = 'page'
const SEARCH_PARAM = 'search'
const DEPARTMENT_PARAM = 'department_id'
const POSITION_PARAM = 'position_id'
const STATUS_PARAM = 'status'
const TYPE_PARAM = 'employment_type'

export function createHrEmployeeFilters() {
  return { search: '', department_id: '', position_id: '', status: '', employment_type: '', page: FIRST_PAGE }
}

export function buildHrEmployeeListParams(employeeFilters) {
  // applyPageChange returns its input unchanged for an invalid page, so the page falls back to 1
  const listParams = { [PAGE_PARAM]: applyPageChange({ page: FIRST_PAGE }, employeeFilters?.page).page }
  const normalizedSearch = normalizeSearchText(employeeFilters?.search)
  const departmentId = toRecordId(employeeFilters?.department_id)
  const positionId = toRecordId(employeeFilters?.position_id)
  const statusFilter = pickOptionValue(EMPLOYMENT_STATUS_OPTIONS, employeeFilters?.status)
  const typeFilter = pickOptionValue(EMPLOYMENT_TYPE_OPTIONS, employeeFilters?.employment_type)
  if (normalizedSearch !== '') listParams[SEARCH_PARAM] = normalizedSearch
  if (departmentId !== null) listParams[DEPARTMENT_PARAM] = departmentId
  if (positionId !== null) listParams[POSITION_PARAM] = positionId
  if (statusFilter !== '') listParams[STATUS_PARAM] = statusFilter
  if (typeFilter !== '') listParams[TYPE_PARAM] = typeFilter
  return listParams
}

export function applyHrDepartmentChange(employeeFilters, nextDepartmentId) {
  return { ...employeeFilters, department_id: toIdText(nextDepartmentId), page: FIRST_PAGE }
}

export function applyHrPositionChange(employeeFilters, nextPositionId) {
  return { ...employeeFilters, position_id: toIdText(nextPositionId), page: FIRST_PAGE }
}

export function applyHrStatusChange(employeeFilters, nextStatus) {
  return { ...employeeFilters, status: pickOptionValue(EMPLOYMENT_STATUS_OPTIONS, nextStatus), page: FIRST_PAGE }
}

export function applyHrEmploymentTypeChange(employeeFilters, nextType) {
  return { ...employeeFilters, employment_type: pickOptionValue(EMPLOYMENT_TYPE_OPTIONS, nextType), page: FIRST_PAGE }
}
