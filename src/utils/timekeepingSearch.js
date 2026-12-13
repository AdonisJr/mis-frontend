import { FIRST_PAGE, normalizeSearchText } from '@/utils/studentSearch.js'
import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { toRecordId } from '@/utils/sectionForm.js'
import { REQUEST_STATUS_OPTIONS } from '@/utils/timekeepingRequestDisplay.js'

const DEFAULT_REQUEST_STATUS = 'pending'

function isValidPage(pageNumber) {
  return Number.isInteger(pageNumber) && pageNumber >= FIRST_PAGE
}

export function createDtrFilters() {
  return { payPeriodId: '', departmentId: '', search: '', page: FIRST_PAGE }
}

export function buildDtrParams(dtrFilters) {
  const payPeriodId = toRecordId(dtrFilters?.payPeriodId)
  if (payPeriodId === null) return null
  const dtrParams = { pay_period_id: payPeriodId, page: isValidPage(dtrFilters.page) ? dtrFilters.page : FIRST_PAGE }
  const departmentId = toRecordId(dtrFilters.departmentId)
  const normalizedSearch = normalizeSearchText(dtrFilters.search)
  if (departmentId !== null) dtrParams.department_id = departmentId
  if (normalizedSearch !== '') dtrParams.search = normalizedSearch
  return dtrParams
}

export function createRequestFilters() {
  return { status: DEFAULT_REQUEST_STATUS, employeeId: '', dateFrom: '', dateTo: '', page: FIRST_PAGE }
}

export function buildRequestParams(requestFilters) {
  const isKnownStatus = REQUEST_STATUS_OPTIONS.some((option) => option.value === requestFilters?.status)
  const employeeId = toRecordId(requestFilters?.employeeId)
  const requestParams = { page: isValidPage(requestFilters?.page) ? requestFilters.page : FIRST_PAGE }
  if (isKnownStatus) requestParams.status = requestFilters.status
  if (employeeId !== null) requestParams.employee_id = employeeId
  if (isRealIsoDate(requestFilters?.dateFrom)) requestParams.date_from = requestFilters.dateFrom
  if (isRealIsoDate(requestFilters?.dateTo)) requestParams.date_to = requestFilters.dateTo
  return requestParams
}

export function applyRequestFilterChange(requestFilters, filterChange) {
  return { ...requestFilters, [filterChange.key]: filterChange.value, page: FIRST_PAGE }
}

// inactive schedules stay in the picker for their past periods, but never win the default
export function pickDefaultSchedule(schedules) {
  if (!Array.isArray(schedules) || schedules.length === 0) return null
  const activeSchedules = schedules.filter((schedule) => schedule.is_active !== false)
  const defaultSchedule = activeSchedules.find((schedule) => schedule.is_default === true)
  return defaultSchedule ?? activeSchedules[0] ?? schedules[0]
}
