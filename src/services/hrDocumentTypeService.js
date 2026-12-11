import http from '@/services/http.js'

const HR_DOCUMENT_TYPES_PATH = '/hr/document-types'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const INVALID_HR_DOCUMENT_TYPES_ID_MESSAGE = 'A valid document type id is required.'
const FIRST_PAGE = 1
const SECOND_PAGE = 2

function assertHrDocumentTypeId(hrDocumentTypeId) {
  if (Number.isInteger(hrDocumentTypeId) && hrDocumentTypeId > 0) return
  throw new Error(INVALID_HR_DOCUMENT_TYPES_ID_MESSAGE)
}

function buildHrDocumentTypePath(hrDocumentTypeId) {
  assertHrDocumentTypeId(hrDocumentTypeId)
  return `${HR_DOCUMENT_TYPES_PATH}/${hrDocumentTypeId}`
}

export async function fetchHrDocumentTypes(hrDocumentTypeListParams) {
  const response = await http.get(HR_DOCUMENT_TYPES_PATH, { params: hrDocumentTypeListParams })
  return response.data
}

export async function fetchAllHrDocumentTypes(hrDocumentTypeListParams) {
  const firstPageResponse = await fetchHrDocumentTypes({ ...hrDocumentTypeListParams, page: FIRST_PAGE })
  const lastPage = firstPageResponse?.meta?.last_page
  const laterPageNumbers = Number.isInteger(lastPage)
    ? Array.from({ length: Math.max(lastPage - FIRST_PAGE, 0) }, (_unused, index) => index + SECOND_PAGE)
    : []
  const laterPageResponses = await Promise.all(
    laterPageNumbers.map((pageNumber) => fetchHrDocumentTypes({ ...hrDocumentTypeListParams, page: pageNumber })),
  )
  const pageResponses = [firstPageResponse, ...laterPageResponses]
  return { document_types: pageResponses.flatMap((recordPage) => recordPage?.document_types ?? []) }
}

export async function createHrDocumentType(hrDocumentTypePayload) {
  const response = await http.post(HR_DOCUMENT_TYPES_PATH, hrDocumentTypePayload)
  return response.data
}

export async function updateHrDocumentType(hrDocumentTypeId, hrDocumentTypePayload) {
  const response = await http.put(buildHrDocumentTypePath(hrDocumentTypeId), hrDocumentTypePayload)
  return response.data
}

export async function deactivateHrDocumentType(hrDocumentTypeId) {
  const response = await http.put(buildHrDocumentTypePath(hrDocumentTypeId) + DEACTIVATE_SEGMENT)
  return response.data
}

export async function reactivateHrDocumentType(hrDocumentTypeId) {
  const response = await http.put(buildHrDocumentTypePath(hrDocumentTypeId) + REACTIVATE_SEGMENT)
  return response.data
}

export async function deleteHrDocumentType(hrDocumentTypeId) {
  const response = await http.delete(buildHrDocumentTypePath(hrDocumentTypeId))
  return response.data
}
