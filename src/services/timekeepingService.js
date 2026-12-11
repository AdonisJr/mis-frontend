import http from '@/services/http.js'

const DAILY_RECORDS_PATH = '/hr/daily-records'
const PAY_PERIODS_PATH = '/hr/pay-periods'
const SUMMARY_SEGMENT = '/timekeeping-summary'
const INVALID_PERIOD_ID_MESSAGE = 'A valid pay period id is required.'

export async function fetchDailyRecords(dailyRecordParams) {
  const response = await http.get(DAILY_RECORDS_PATH, { params: dailyRecordParams })
  return response.data
}

export async function fetchTimekeepingSummary(payPeriodId) {
  if (!Number.isInteger(payPeriodId) || payPeriodId <= 0) throw new Error(INVALID_PERIOD_ID_MESSAGE)
  const response = await http.get(`${PAY_PERIODS_PATH}/${payPeriodId}${SUMMARY_SEGMENT}`)
  return response.data
}
