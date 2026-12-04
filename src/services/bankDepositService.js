import http from '@/services/http.js'

const BANK_DEPOSITS_PATH = '/bank-deposits'
const UNDEPOSITED_PATH = '/bank-deposits/undeposited'
const VOID_SEGMENT = '/void'
const INVALID_DEPOSIT_ID_MESSAGE = 'A valid bank deposit id is required.'

function buildBankDepositPath(depositId) {
  if (!Number.isInteger(depositId) || depositId <= 0) {
    throw new Error(INVALID_DEPOSIT_ID_MESSAGE)
  }
  return `${BANK_DEPOSITS_PATH}/${depositId}`
}

export async function fetchBankDeposits(depositListParams) {
  const response = await http.get(BANK_DEPOSITS_PATH, { params: depositListParams })
  return response.data
}

export async function fetchBankDeposit(depositId) {
  const response = await http.get(buildBankDepositPath(depositId))
  return response.data
}

export async function createBankDeposit(depositPayload) {
  const response = await http.post(BANK_DEPOSITS_PATH, depositPayload)
  return response.data
}

export async function voidBankDeposit(depositId, voidPayload) {
  const response = await http.put(buildBankDepositPath(depositId) + VOID_SEGMENT, voidPayload)
  return response.data
}

export async function fetchUndepositedCollections() {
  const response = await http.get(UNDEPOSITED_PATH)
  return response.data
}
