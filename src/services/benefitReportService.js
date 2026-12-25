import http from '@/services/http.js'

const ENROLLMENT_REPORT_PATH = '/hr/benefit-reports/enrollments'
const PREMIUM_SUMMARY_PATH = '/hr/benefit-reports/premium-summary'
const COVERAGE_GAPS_PATH = '/hr/benefit-reports/coverage-gaps'

export async function fetchEnrollmentReport(reportParams) {
  const response = await http.get(ENROLLMENT_REPORT_PATH, { params: reportParams })
  return response.data
}

export async function fetchPremiumSummary(reportParams) {
  const response = await http.get(PREMIUM_SUMMARY_PATH, { params: reportParams })
  return response.data
}

export async function fetchCoverageGaps(reportParams) {
  const response = await http.get(COVERAGE_GAPS_PATH, { params: reportParams })
  return response.data
}
