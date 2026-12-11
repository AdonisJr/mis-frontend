import http from '@/services/http.js'

const PAY_ITEM_TYPES_PATH = '/hr/pay-item-types'
const ACCOUNT_OPTIONS_PATH = '/hr/account-options'
const INVALID_TYPE_ID_MESSAGE = 'A valid pay item type id is required.'

function assertTypeId(typeId) {
  if (Number.isInteger(typeId) && typeId > 0) return
  throw new Error(INVALID_TYPE_ID_MESSAGE)
}

function buildTypePath(typeId) {
  assertTypeId(typeId)
  return `${PAY_ITEM_TYPES_PATH}/${typeId}`
}

export async function fetchPayItemTypes(typeListParams) {
  const response = await http.get(PAY_ITEM_TYPES_PATH, { params: typeListParams })
  return response.data
}

export async function createPayItemType(typePayload) {
  const response = await http.post(PAY_ITEM_TYPES_PATH, typePayload)
  return response.data
}

export async function updatePayItemType(typeId, typePayload) {
  const response = await http.put(buildTypePath(typeId), typePayload)
  return response.data
}

export async function deletePayItemType(typeId) {
  const response = await http.delete(buildTypePath(typeId))
  return response.data
}

export async function fetchAccountOptions() {
  const response = await http.get(ACCOUNT_OPTIONS_PATH)
  return response.data
}
