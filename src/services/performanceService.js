import http from '@/services/http.js'

const REVIEW_TEMPLATES_PATH = '/hr/review-templates'
const REVIEW_CYCLES_PATH = '/hr/review-cycles'
const PERFORMANCE_REVIEWS_PATH = '/hr/performance-reviews'
const HR_EMPLOYEES_PATH = '/hr/employees'
const OBSERVATIONS_PATH = '/hr/review-observations'
const COPY_SEGMENT = '/copy'
const DEACTIVATE_SEGMENT = '/deactivate'
const REACTIVATE_SEGMENT = '/reactivate'
const OPEN_SEGMENT = '/open'
const CLOSE_SEGMENT = '/close'
const SCORES_SEGMENT = '/scores'
const GOALS_SEGMENT = '/goals'
const SUBMIT_SEGMENT = '/submit'
const REOPEN_SEGMENT = '/reopen'
const ACKNOWLEDGE_SEGMENT = '/acknowledge'
const REVIEWER_SEGMENT = '/reviewer'
const OBSERVATIONS_SEGMENT = '/observations'
const PERFORMANCE_REVIEWS_SEGMENT = '/performance-reviews'
const INVALID_ID_MESSAGE = 'A valid record id is required.'

function buildRecordPath(basePath, recordId) {
  if (!Number.isInteger(recordId) || recordId <= 0) throw new Error(INVALID_ID_MESSAGE)
  return `${basePath}/${recordId}`
}

async function getData(path, requestConfig) {
  const response = await http.get(path, requestConfig)
  return response.data
}

async function postData(path, payload) {
  const response = await http.post(path, payload)
  return response.data
}

async function putData(path, payload) {
  const response = payload === undefined ? await http.put(path) : await http.put(path, payload)
  return response.data
}

async function deleteData(path) {
  const response = await http.delete(path)
  return response.data
}

export async function fetchReviewTemplates() {
  return getData(REVIEW_TEMPLATES_PATH)
}

export async function createReviewTemplate(templatePayload) {
  return postData(REVIEW_TEMPLATES_PATH, templatePayload)
}

export async function updateReviewTemplate(templateId, templatePayload) {
  return putData(buildRecordPath(REVIEW_TEMPLATES_PATH, templateId), templatePayload)
}

export async function deleteReviewTemplate(templateId) {
  return deleteData(buildRecordPath(REVIEW_TEMPLATES_PATH, templateId))
}

export async function copyReviewTemplate(templateId, copyName) {
  const copyPath = buildRecordPath(REVIEW_TEMPLATES_PATH, templateId) + COPY_SEGMENT
  return postData(copyPath, { name: copyName })
}

export async function deactivateReviewTemplate(templateId) {
  return putData(buildRecordPath(REVIEW_TEMPLATES_PATH, templateId) + DEACTIVATE_SEGMENT)
}

export async function reactivateReviewTemplate(templateId) {
  return putData(buildRecordPath(REVIEW_TEMPLATES_PATH, templateId) + REACTIVATE_SEGMENT)
}

export async function fetchReviewCycles(listParams) {
  return getData(REVIEW_CYCLES_PATH, { params: listParams })
}

export async function fetchReviewCycle(cycleId) {
  return getData(buildRecordPath(REVIEW_CYCLES_PATH, cycleId))
}

export async function createReviewCycle(cyclePayload) {
  return postData(REVIEW_CYCLES_PATH, cyclePayload)
}

export async function updateReviewCycle(cycleId, cyclePayload) {
  return putData(buildRecordPath(REVIEW_CYCLES_PATH, cycleId), cyclePayload)
}

export async function deleteReviewCycle(cycleId) {
  return deleteData(buildRecordPath(REVIEW_CYCLES_PATH, cycleId))
}

export async function openReviewCycle(cycleId) {
  return putData(buildRecordPath(REVIEW_CYCLES_PATH, cycleId) + OPEN_SEGMENT)
}

export async function closeReviewCycle(cycleId) {
  return putData(buildRecordPath(REVIEW_CYCLES_PATH, cycleId) + CLOSE_SEGMENT)
}

export async function fetchPerformanceReviews(listParams) {
  return getData(PERFORMANCE_REVIEWS_PATH, { params: listParams })
}

export async function fetchEmployeePerformanceReviews(employeeId) {
  const employeePath = buildRecordPath(HR_EMPLOYEES_PATH, employeeId)
  return getData(employeePath + PERFORMANCE_REVIEWS_SEGMENT)
}

export async function reassignReviewer(reviewId, reviewerEmployeeId) {
  const reviewerPath = buildRecordPath(PERFORMANCE_REVIEWS_PATH, reviewId) + REVIEWER_SEGMENT
  return putData(reviewerPath, { reviewer_employee_id: reviewerEmployeeId })
}

export async function reopenReview(reviewId, notePayload) {
  return putData(buildRecordPath(PERFORMANCE_REVIEWS_PATH, reviewId) + REOPEN_SEGMENT, notePayload)
}

export async function acknowledgeReview(reviewId, notePayload) {
  return putData(buildRecordPath(PERFORMANCE_REVIEWS_PATH, reviewId) + ACKNOWLEDGE_SEGMENT, notePayload)
}

export async function fetchReview(reviewId) {
  return getData(buildRecordPath(PERFORMANCE_REVIEWS_PATH, reviewId))
}

export async function saveReviewScores(reviewId, scoresPayload) {
  return putData(buildRecordPath(PERFORMANCE_REVIEWS_PATH, reviewId) + SCORES_SEGMENT, scoresPayload)
}

export async function replaceReviewGoals(reviewId, goalsPayload) {
  return putData(buildRecordPath(PERFORMANCE_REVIEWS_PATH, reviewId) + GOALS_SEGMENT, goalsPayload)
}

export async function submitReview(reviewId, notePayload) {
  return putData(buildRecordPath(PERFORMANCE_REVIEWS_PATH, reviewId) + SUBMIT_SEGMENT, notePayload)
}

export async function createReviewObservation(reviewId, observationPayload) {
  const observationsPath = buildRecordPath(PERFORMANCE_REVIEWS_PATH, reviewId) + OBSERVATIONS_SEGMENT
  return postData(observationsPath, observationPayload)
}

export async function updateReviewObservation(observationId, observationPayload) {
  return putData(buildRecordPath(OBSERVATIONS_PATH, observationId), observationPayload)
}

export async function deleteReviewObservation(observationId) {
  return deleteData(buildRecordPath(OBSERVATIONS_PATH, observationId))
}
