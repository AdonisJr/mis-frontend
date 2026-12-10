import http from '@/services/http.js'

const REQUIREMENT_TYPES_PATH = '/requirement-types'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const INVALID_REQUIREMENT_TYPE_ID_MESSAGE = 'A valid requirement type id is required.'
const FIRST_REQUIREMENT_TYPE_PAGE = 1
const SECOND_REQUIREMENT_TYPE_PAGE = 2

function assertRequirementTypeId(requirementTypeId) {
  if (Number.isInteger(requirementTypeId) && requirementTypeId > 0) return
  throw new Error(INVALID_REQUIREMENT_TYPE_ID_MESSAGE)
}

function buildRequirementTypePath(requirementTypeId) {
  assertRequirementTypeId(requirementTypeId)
  return `${REQUIREMENT_TYPES_PATH}/${requirementTypeId}`
}

export async function fetchRequirementTypes(requirementTypeListParams) {
  const response = await http.get(REQUIREMENT_TYPES_PATH, { params: requirementTypeListParams })
  return response.data
}

export async function fetchAllRequirementTypes(requirementTypeListParams) {
  const firstPageResponse = await fetchRequirementTypes({
    ...requirementTypeListParams,
    page: FIRST_REQUIREMENT_TYPE_PAGE,
  })
  const lastPage = firstPageResponse?.meta?.last_page
  const laterPageNumbers = Number.isInteger(lastPage)
    ? Array.from(
        { length: Math.max(lastPage - FIRST_REQUIREMENT_TYPE_PAGE, 0) },
        (_unused, index) => index + SECOND_REQUIREMENT_TYPE_PAGE,
      )
    : []
  const laterPageResponses = await Promise.all(
    laterPageNumbers.map((pageNumber) => fetchRequirementTypes({ ...requirementTypeListParams, page: pageNumber })),
  )
  const pageResponses = [firstPageResponse, ...laterPageResponses]
  return { requirement_types: pageResponses.flatMap((typePage) => typePage?.requirement_types ?? []) }
}

export async function createRequirementType(requirementTypePayload) {
  const response = await http.post(REQUIREMENT_TYPES_PATH, requirementTypePayload)
  return response.data
}

export async function updateRequirementType(requirementTypeId, requirementTypePayload) {
  const response = await http.put(buildRequirementTypePath(requirementTypeId), requirementTypePayload)
  return response.data
}

export async function deactivateRequirementType(requirementTypeId) {
  const response = await http.put(buildRequirementTypePath(requirementTypeId) + DEACTIVATE_SEGMENT)
  return response.data
}

export async function reactivateRequirementType(requirementTypeId) {
  const response = await http.put(buildRequirementTypePath(requirementTypeId) + REACTIVATE_SEGMENT)
  return response.data
}

export async function deleteRequirementType(requirementTypeId) {
  const response = await http.delete(buildRequirementTypePath(requirementTypeId))
  return response.data
}
