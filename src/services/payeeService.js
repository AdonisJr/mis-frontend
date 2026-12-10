import http from '@/services/http.js'

const PAYEES_PATH = '/payees'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const INVALID_PAYEE_ID_MESSAGE = 'A valid payee id is required.'
const FIRST_PAYEE_PAGE = 1
const SECOND_PAYEE_PAGE = 2

function assertPayeeId(payeeId) {
  if (Number.isInteger(payeeId) && payeeId > 0) return
  throw new Error(INVALID_PAYEE_ID_MESSAGE)
}

function buildPayeePath(payeeId) {
  assertPayeeId(payeeId)
  return `${PAYEES_PATH}/${payeeId}`
}

export async function fetchPayees(payeeListParams) {
  const response = await http.get(PAYEES_PATH, { params: payeeListParams })
  return response.data
}

export async function fetchAllPayees(payeeListParams) {
  const firstPageResponse = await fetchPayees({ ...payeeListParams, page: FIRST_PAYEE_PAGE })
  const lastPage = firstPageResponse?.meta?.last_page
  const laterPageNumbers = Number.isInteger(lastPage)
    ? Array.from(
        { length: Math.max(lastPage - FIRST_PAYEE_PAGE, 0) },
        (_unused, index) => index + SECOND_PAYEE_PAGE,
      )
    : []
  const laterPageResponses = await Promise.all(
    laterPageNumbers.map((pageNumber) => fetchPayees({ ...payeeListParams, page: pageNumber })),
  )
  const pageResponses = [firstPageResponse, ...laterPageResponses]
  return { payees: pageResponses.flatMap((payeePage) => payeePage?.payees ?? []) }
}

export async function createPayee(payeePayload) {
  const response = await http.post(PAYEES_PATH, payeePayload)
  return response.data
}

export async function updatePayee(payeeId, payeePayload) {
  const response = await http.put(buildPayeePath(payeeId), payeePayload)
  return response.data
}

export async function deactivatePayee(payeeId) {
  const response = await http.put(buildPayeePath(payeeId) + DEACTIVATE_SEGMENT)
  return response.data
}

export async function reactivatePayee(payeeId) {
  const response = await http.put(buildPayeePath(payeeId) + REACTIVATE_SEGMENT)
  return response.data
}

export async function deletePayee(payeeId) {
  const response = await http.delete(buildPayeePath(payeeId))
  return response.data
}
