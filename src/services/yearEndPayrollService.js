import http from '@/services/http.js'

const THIRTEENTH_MONTH_PATH = '/hr/thirteenth-month'
const THIRTEENTH_MONTH_RUNS_PATH = '/hr/thirteenth-month-runs'
const ANNUALIZATION_PATH = '/hr/annualization'
const ANNUALIZATION_RUNS_PATH = '/hr/annualization-runs'
const TAX_ANNUALIZATIONS_PATH = '/hr/tax-annualizations'
const HR_EMPLOYEES_PATH = '/hr/employees'
const PREVIOUS_EMPLOYER_INCOMES_PATH = '/hr/previous-employer-incomes'
const TAX_EXEMPTION_CEILINGS_PATH = '/hr/tax-exemption-ceilings'
const PREVIOUS_EMPLOYER_INCOMES_SEGMENT = '/previous-employer-incomes'
const FINAL_PAY_SEGMENT = '/final-pay'
const CERTIFICATE_SEGMENT = '/certificate-of-employment'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_INCOME_ID_MESSAGE = 'A valid income id is required.'
const FIRST_PREVIEW_PAGE = 1
const SECOND_PREVIEW_PAGE = 2

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildEmployeePath(employeeId) {
  assertRecordId(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}`
}

function buildIncomePath(incomeId) {
  assertRecordId(incomeId, INVALID_INCOME_ID_MESSAGE)
  return `${PREVIOUS_EMPLOYER_INCOMES_PATH}/${incomeId}`
}

export async function fetchThirteenthMonthPreview(previewParams) {
  const response = await http.get(THIRTEENTH_MONTH_PATH, { params: previewParams })
  return response.data
}

export async function createThirteenthMonthRun(runPayload) {
  const response = await http.post(THIRTEENTH_MONTH_RUNS_PATH, runPayload)
  return response.data
}

export async function fetchAnnualizationPreview(previewParams) {
  const response = await http.get(ANNUALIZATION_PATH, { params: previewParams })
  return response.data
}

export async function createAnnualizationRun(runPayload) {
  const response = await http.post(ANNUALIZATION_RUNS_PATH, runPayload)
  return response.data
}

export async function fetchTaxAnnualizations(resultParams) {
  const response = await http.get(TAX_ANNUALIZATIONS_PATH, { params: resultParams })
  return response.data
}

export async function fetchPreviousEmployerIncomes(employeeId) {
  const response = await http.get(buildEmployeePath(employeeId) + PREVIOUS_EMPLOYER_INCOMES_SEGMENT)
  return response.data
}

export async function createPreviousEmployerIncome(employeeId, incomePayload) {
  const response = await http.post(buildEmployeePath(employeeId) + PREVIOUS_EMPLOYER_INCOMES_SEGMENT, incomePayload)
  return response.data
}

export async function updatePreviousEmployerIncome(incomeId, incomePayload) {
  const response = await http.put(buildIncomePath(incomeId), incomePayload)
  return response.data
}

export async function deletePreviousEmployerIncome(incomeId) {
  const response = await http.delete(buildIncomePath(incomeId))
  return response.data
}

export async function fetchFinalPay(employeeId) {
  const response = await http.get(buildEmployeePath(employeeId) + FINAL_PAY_SEGMENT)
  return response.data
}

export async function createFinalPayRun(employeeId, runPayload) {
  const response = await http.post(buildEmployeePath(employeeId) + FINAL_PAY_SEGMENT, runPayload)
  return response.data
}

export async function fetchCertificateOfEmployment(employeeId) {
  const response = await http.get(buildEmployeePath(employeeId) + CERTIFICATE_SEGMENT)
  return response.data
}

export async function fetchTaxExemptionCeilings() {
  const response = await http.get(TAX_EXEMPTION_CEILINGS_PATH)
  return response.data
}

export async function createTaxExemptionCeiling(ceilingPayload) {
  const response = await http.post(TAX_EXEMPTION_CEILINGS_PATH, ceilingPayload)
  return response.data
}

function listLaterPageNumbers(firstPageResponse) {
  const lastPage = firstPageResponse?.meta?.last_page
  if (!Number.isInteger(lastPage)) return []
  return Array.from({ length: Math.max(lastPage - FIRST_PREVIEW_PAGE, 0) }, (_unused, index) => index + SECOND_PREVIEW_PAGE)
}

async function walkPreviewPages(fetchPreviewPage, previewParams) {
  const firstPageResponse = await fetchPreviewPage({ ...previewParams, page: FIRST_PREVIEW_PAGE })
  const laterPageResponses = await Promise.all(
    listLaterPageNumbers(firstPageResponse).map((pageNumber) => fetchPreviewPage({ ...previewParams, page: pageNumber })),
  )
  return [firstPageResponse, ...laterPageResponses].flatMap((previewPage) => previewPage?.employees ?? [])
}

export function fetchAllThirteenthMonthPreview(previewParams) {
  return walkPreviewPages(fetchThirteenthMonthPreview, previewParams)
}

export function fetchAllAnnualizationPreview(previewParams) {
  return walkPreviewPages(fetchAnnualizationPreview, previewParams)
}
