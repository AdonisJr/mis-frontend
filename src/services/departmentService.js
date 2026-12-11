import http from '@/services/http.js'

const DEPARTMENTS_PATH = '/hr/departments'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const INVALID_DEPARTMENTS_ID_MESSAGE = 'A valid department id is required.'
const FIRST_PAGE = 1
const SECOND_PAGE = 2

function assertDepartmentId(departmentId) {
  if (Number.isInteger(departmentId) && departmentId > 0) return
  throw new Error(INVALID_DEPARTMENTS_ID_MESSAGE)
}

function buildDepartmentPath(departmentId) {
  assertDepartmentId(departmentId)
  return `${DEPARTMENTS_PATH}/${departmentId}`
}

export async function fetchDepartments(departmentListParams) {
  const response = await http.get(DEPARTMENTS_PATH, { params: departmentListParams })
  return response.data
}

export async function fetchAllDepartments(departmentListParams) {
  const firstPageResponse = await fetchDepartments({ ...departmentListParams, page: FIRST_PAGE })
  const lastPage = firstPageResponse?.meta?.last_page
  const laterPageNumbers = Number.isInteger(lastPage)
    ? Array.from({ length: Math.max(lastPage - FIRST_PAGE, 0) }, (_unused, index) => index + SECOND_PAGE)
    : []
  const laterPageResponses = await Promise.all(
    laterPageNumbers.map((pageNumber) => fetchDepartments({ ...departmentListParams, page: pageNumber })),
  )
  const pageResponses = [firstPageResponse, ...laterPageResponses]
  return { departments: pageResponses.flatMap((recordPage) => recordPage?.departments ?? []) }
}

export async function createDepartment(departmentPayload) {
  const response = await http.post(DEPARTMENTS_PATH, departmentPayload)
  return response.data
}

export async function updateDepartment(departmentId, departmentPayload) {
  const response = await http.put(buildDepartmentPath(departmentId), departmentPayload)
  return response.data
}

export async function deactivateDepartment(departmentId) {
  const response = await http.put(buildDepartmentPath(departmentId) + DEACTIVATE_SEGMENT)
  return response.data
}

export async function reactivateDepartment(departmentId) {
  const response = await http.put(buildDepartmentPath(departmentId) + REACTIVATE_SEGMENT)
  return response.data
}

export async function deleteDepartment(departmentId) {
  const response = await http.delete(buildDepartmentPath(departmentId))
  return response.data
}
