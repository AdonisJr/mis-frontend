import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { buildCalendarGridRange } from '@/utils/leaveCalendarDisplay.js'
import { LEAVE_REQUEST_STATUS_OPTIONS } from '@/utils/leaveDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { FIRST_PAGE, normalizeSearchText } from '@/utils/studentSearch.js'

const YEAR_PATTERN = /^\d{4}$/
const PENDING_STATUS = 'pending'

function isValidPage(pageNumber) {
  return Number.isInteger(pageNumber) && pageNumber >= FIRST_PAGE
}

export function createLeaveRequestFilters() {
  return { status: PENDING_STATUS, employeeId: '', leaveTypeId: '', dateFrom: '', dateTo: '', page: FIRST_PAGE }
}

export function createLeaveBalanceFilters(yearText) {
  return { year: yearText, leaveTypeId: '', departmentId: '', search: '', page: FIRST_PAGE }
}

function addRecordId(listParams, paramKey, idValue) {
  const recordId = toRecordId(idValue)
  if (recordId !== null) listParams[paramKey] = recordId
}

function addIsoDate(listParams, paramKey, dateValue) {
  if (isRealIsoDate(dateValue)) listParams[paramKey] = dateValue
}

export function buildLeaveRequestParams(requestFilters) {
  const listParams = { page: isValidPage(requestFilters?.page) ? requestFilters.page : FIRST_PAGE }
  const isKnownStatus = LEAVE_REQUEST_STATUS_OPTIONS.some((option) => option.value === requestFilters?.status)
  if (isKnownStatus) listParams.status = requestFilters.status
  addRecordId(listParams, 'employee_id', requestFilters?.employeeId)
  addRecordId(listParams, 'leave_type_id', requestFilters?.leaveTypeId)
  addIsoDate(listParams, 'date_from', requestFilters?.dateFrom)
  addIsoDate(listParams, 'date_to', requestFilters?.dateTo)
  return listParams
}

export function buildLeaveBalanceParams(balanceFilters) {
  const listParams = { page: isValidPage(balanceFilters?.page) ? balanceFilters.page : FIRST_PAGE }
  if (YEAR_PATTERN.test(balanceFilters?.year ?? '')) listParams.year = Number(balanceFilters.year)
  addRecordId(listParams, 'leave_type_id', balanceFilters?.leaveTypeId)
  addRecordId(listParams, 'department_id', balanceFilters?.departmentId)
  const normalizedSearch = normalizeSearchText(balanceFilters?.search)
  if (normalizedSearch !== '') listParams.search = normalizedSearch
  return listParams
}

export function applyLeaveFilterChange(filters, filterChange) {
  if (!(filterChange?.key in filters) || filterChange.key === 'page') return filters
  return { ...filters, [filterChange.key]: filterChange.value, page: FIRST_PAGE }
}

export function buildLeaveCalendarParams(monthText, departmentIdText) {
  const gridRange = buildCalendarGridRange(monthText)
  if (gridRange === null) return null
  const departmentId = toRecordId(departmentIdText)
  return departmentId === null ? gridRange : { ...gridRange, department_id: departmentId }
}
