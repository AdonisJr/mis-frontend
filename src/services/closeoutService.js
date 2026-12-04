import http from '@/services/http.js'

const CLOSEOUTS_PATH = '/cashier-closeouts'
const MY_DAY_PATH = '/cashier-closeouts/my-day'
const MY_CLOSEOUTS_PATH = '/cashier-closeouts/mine'
const COUNTS_SEGMENT = '/counts'
const SUBMIT_SEGMENT = '/submit'
const VERIFY_SEGMENT = '/verify'
const REOPEN_SEGMENT = '/reopen'
const INVALID_CLOSEOUT_ID_MESSAGE = 'A valid closeout id is required.'

function buildCloseoutPath(closeoutId) {
  if (!Number.isInteger(closeoutId) || closeoutId <= 0) {
    throw new Error(INVALID_CLOSEOUT_ID_MESSAGE)
  }
  return `${CLOSEOUTS_PATH}/${closeoutId}`
}

export async function fetchMyDayCloseout(businessDate) {
  const response = await http.get(MY_DAY_PATH, { params: { business_date: businessDate } })
  return response.data
}

export async function saveMyDayCloseoutCounts(countsPayload) {
  const response = await http.put(MY_DAY_PATH + COUNTS_SEGMENT, countsPayload)
  return response.data
}

export async function submitMyDayCloseout(submitPayload) {
  const response = await http.put(MY_DAY_PATH + SUBMIT_SEGMENT, submitPayload)
  return response.data
}

export async function fetchMyCloseouts(myCloseoutParams) {
  const response = await http.get(MY_CLOSEOUTS_PATH, { params: myCloseoutParams })
  return response.data
}

export async function fetchCloseouts(closeoutListParams) {
  const response = await http.get(CLOSEOUTS_PATH, { params: closeoutListParams })
  return response.data
}

export async function fetchCloseout(closeoutId) {
  const response = await http.get(buildCloseoutPath(closeoutId))
  return response.data
}

export async function verifyCloseout(closeoutId) {
  const response = await http.put(buildCloseoutPath(closeoutId) + VERIFY_SEGMENT)
  return response.data
}

export async function reopenCloseout(closeoutId, reopenPayload) {
  const response = await http.put(buildCloseoutPath(closeoutId) + REOPEN_SEGMENT, reopenPayload)
  return response.data
}
