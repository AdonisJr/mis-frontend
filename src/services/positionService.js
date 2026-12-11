import http from '@/services/http.js'

const POSITIONS_PATH = '/hr/positions'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const INVALID_POSITIONS_ID_MESSAGE = 'A valid position id is required.'
const FIRST_PAGE = 1
const SECOND_PAGE = 2

function assertPositionId(positionId) {
  if (Number.isInteger(positionId) && positionId > 0) return
  throw new Error(INVALID_POSITIONS_ID_MESSAGE)
}

function buildPositionPath(positionId) {
  assertPositionId(positionId)
  return `${POSITIONS_PATH}/${positionId}`
}

export async function fetchPositions(positionListParams) {
  const response = await http.get(POSITIONS_PATH, { params: positionListParams })
  return response.data
}

export async function fetchAllPositions(positionListParams) {
  const firstPageResponse = await fetchPositions({ ...positionListParams, page: FIRST_PAGE })
  const lastPage = firstPageResponse?.meta?.last_page
  const laterPageNumbers = Number.isInteger(lastPage)
    ? Array.from({ length: Math.max(lastPage - FIRST_PAGE, 0) }, (_unused, index) => index + SECOND_PAGE)
    : []
  const laterPageResponses = await Promise.all(
    laterPageNumbers.map((pageNumber) => fetchPositions({ ...positionListParams, page: pageNumber })),
  )
  const pageResponses = [firstPageResponse, ...laterPageResponses]
  return { positions: pageResponses.flatMap((recordPage) => recordPage?.positions ?? []) }
}

export async function createPosition(positionPayload) {
  const response = await http.post(POSITIONS_PATH, positionPayload)
  return response.data
}

export async function updatePosition(positionId, positionPayload) {
  const response = await http.put(buildPositionPath(positionId), positionPayload)
  return response.data
}

export async function deactivatePosition(positionId) {
  const response = await http.put(buildPositionPath(positionId) + DEACTIVATE_SEGMENT)
  return response.data
}

export async function reactivatePosition(positionId) {
  const response = await http.put(buildPositionPath(positionId) + REACTIVATE_SEGMENT)
  return response.data
}

export async function deletePosition(positionId) {
  const response = await http.delete(buildPositionPath(positionId))
  return response.data
}
