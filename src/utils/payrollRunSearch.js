import { isRealIsoDate } from '@/utils/disbursementVoucherForm.js'
import { PAYROLL_RUN_PURPOSE_OPTIONS, PAYROLL_RUN_STATUS_OPTIONS, PAYROLL_RUN_TYPE_OPTIONS } from '@/utils/payrollRunDisplay.js'
import { FIRST_PAGE } from '@/utils/studentSearch.js'

function isValidPage(pageNumber) {
  return Number.isInteger(pageNumber) && pageNumber >= FIRST_PAGE
}

function isKnownOption(options, optionValue) {
  return options.some((option) => option.value === optionValue)
}

export function createPayrollRunFilters() {
  return { status: '', type: '', purpose: '', dateFrom: '', dateTo: '', page: FIRST_PAGE }
}

export function buildPayrollRunParams(runFilters) {
  const runParams = { page: isValidPage(runFilters?.page) ? runFilters.page : FIRST_PAGE }
  if (isKnownOption(PAYROLL_RUN_STATUS_OPTIONS, runFilters?.status)) runParams.status = runFilters.status
  if (isKnownOption(PAYROLL_RUN_TYPE_OPTIONS, runFilters?.type)) runParams.type = runFilters.type
  if (isKnownOption(PAYROLL_RUN_PURPOSE_OPTIONS, runFilters?.purpose)) runParams.purpose = runFilters.purpose
  if (isRealIsoDate(runFilters?.dateFrom)) runParams.date_from = runFilters.dateFrom
  if (isRealIsoDate(runFilters?.dateTo)) runParams.date_to = runFilters.dateTo
  return runParams
}

export function applyPayrollRunFilterChange(runFilters, filterChange) {
  if (!(filterChange?.key in runFilters) || filterChange.key === 'page') return runFilters
  return { ...runFilters, [filterChange.key]: filterChange.value, page: FIRST_PAGE }
}
