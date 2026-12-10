import http from '@/services/http.js'

const ACCOUNTING_PERIODS_PATH = '/accounting-periods'
const CLOSE_SEGMENT = '/close'
const REOPEN_SEGMENT = '/reopen'
const YEAR_END_CLOSES_PATH = '/year-end-closes'
const PREPARE_SEGMENT = '/prepare'
const POST_SEGMENT = '/post'
const UNDO_SEGMENT = '/undo'

export async function fetchAccountingYear(accountingYearParams) {
  const response = await http.get(ACCOUNTING_PERIODS_PATH, { params: accountingYearParams })
  return response.data
}

export async function closeAccountingPeriod(closePayload) {
  const response = await http.post(ACCOUNTING_PERIODS_PATH + CLOSE_SEGMENT, closePayload)
  return response.data
}

export async function reopenAccountingPeriod(reopenPayload) {
  const response = await http.post(ACCOUNTING_PERIODS_PATH + REOPEN_SEGMENT, reopenPayload)
  return response.data
}

export async function prepareYearEndClose(yearEndPayload) {
  const response = await http.post(YEAR_END_CLOSES_PATH + PREPARE_SEGMENT, yearEndPayload)
  return response.data
}

export async function postYearEndClose(yearEndPayload) {
  const response = await http.post(YEAR_END_CLOSES_PATH + POST_SEGMENT, yearEndPayload)
  return response.data
}

export async function undoYearEndClose(undoPayload) {
  const response = await http.post(YEAR_END_CLOSES_PATH + UNDO_SEGMENT, undoPayload)
  return response.data
}
