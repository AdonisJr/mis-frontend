import http from '@/services/http.js'

const DISBURSEMENT_VOUCHERS_PATH = '/disbursement-vouchers'
const APPROVE_SEGMENT = '/approve'
const RELEASE_SEGMENT = '/release'
const CANCEL_SEGMENT = '/cancel'
const VOID_SEGMENT = '/void'
const INVALID_VOUCHER_ID_MESSAGE = 'A valid disbursement voucher id is required.'

function assertVoucherId(voucherId) {
  if (Number.isInteger(voucherId) && voucherId > 0) return
  throw new Error(INVALID_VOUCHER_ID_MESSAGE)
}

function buildVoucherPath(voucherId) {
  assertVoucherId(voucherId)
  return `${DISBURSEMENT_VOUCHERS_PATH}/${voucherId}`
}

export async function fetchDisbursementVouchers(voucherListParams) {
  const response = await http.get(DISBURSEMENT_VOUCHERS_PATH, { params: voucherListParams })
  return response.data
}

export async function fetchDisbursementVoucher(voucherId) {
  const response = await http.get(buildVoucherPath(voucherId))
  return response.data
}

export async function createDisbursementVoucher(voucherPayload) {
  const response = await http.post(DISBURSEMENT_VOUCHERS_PATH, voucherPayload)
  return response.data
}

export async function updateDisbursementVoucher(voucherId, voucherPayload) {
  const response = await http.put(buildVoucherPath(voucherId), voucherPayload)
  return response.data
}

export async function approveDisbursementVoucher(voucherId) {
  const response = await http.put(buildVoucherPath(voucherId) + APPROVE_SEGMENT)
  return response.data
}

export async function releaseDisbursementVoucher(voucherId, releasePayload) {
  const response = await http.put(buildVoucherPath(voucherId) + RELEASE_SEGMENT, releasePayload)
  return response.data
}

export async function cancelDisbursementVoucher(voucherId) {
  const response = await http.put(buildVoucherPath(voucherId) + CANCEL_SEGMENT)
  return response.data
}

export async function voidDisbursementVoucher(voucherId, voidPayload) {
  const response = await http.put(buildVoucherPath(voucherId) + VOID_SEGMENT, voidPayload)
  return response.data
}
