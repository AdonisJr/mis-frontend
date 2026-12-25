import http from '@/services/http.js'

const BENEFIT_PLANS_PATH = '/hr/benefit-plans'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const RATES_SEGMENT = '/rates'
const INVALID_PLAN_ID_MESSAGE = 'A valid benefit plan id is required.'

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildPlanPath(planId) {
  assertRecordId(planId, INVALID_PLAN_ID_MESSAGE)
  return `${BENEFIT_PLANS_PATH}/${planId}`
}

export async function fetchBenefitPlans(listParams) {
  const response = await http.get(BENEFIT_PLANS_PATH, { params: listParams })
  return response.data
}

export async function fetchBenefitPlan(planId) {
  const response = await http.get(buildPlanPath(planId))
  return response.data
}

export async function createBenefitPlan(planPayload) {
  const response = await http.post(BENEFIT_PLANS_PATH, planPayload)
  return response.data
}

export async function updateBenefitPlan(planId, planPayload) {
  const response = await http.put(buildPlanPath(planId), planPayload)
  return response.data
}

export async function deleteBenefitPlan(planId) {
  const response = await http.delete(buildPlanPath(planId))
  return response.data
}

export async function deactivateBenefitPlan(planId) {
  const response = await http.put(buildPlanPath(planId) + DEACTIVATE_SEGMENT)
  return response.data
}

export async function reactivateBenefitPlan(planId) {
  const response = await http.put(buildPlanPath(planId) + REACTIVATE_SEGMENT)
  return response.data
}

export async function createBenefitPlanRate(planId, ratePayload) {
  const response = await http.post(buildPlanPath(planId) + RATES_SEGMENT, ratePayload)
  return response.data
}
