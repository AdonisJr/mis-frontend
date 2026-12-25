import http from '@/services/http.js'

const REVIEW_QUEUE_PATH = '/me/review-queue'
const QUEUE_OBSERVATIONS_PATH = '/me/review-queue/observations'
const SCORES_SEGMENT = '/scores'
const GOALS_SEGMENT = '/goals'
const SUBMIT_SEGMENT = '/submit'
const OBSERVATIONS_SEGMENT = '/observations'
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

export async function fetchQueueReviews(listParams) {
  return getData(REVIEW_QUEUE_PATH, { params: listParams })
}

export async function fetchReview(reviewId) {
  return getData(buildRecordPath(REVIEW_QUEUE_PATH, reviewId))
}

export async function saveReviewScores(reviewId, scoresPayload) {
  return putData(buildRecordPath(REVIEW_QUEUE_PATH, reviewId) + SCORES_SEGMENT, scoresPayload)
}

export async function replaceReviewGoals(reviewId, goalsPayload) {
  return putData(buildRecordPath(REVIEW_QUEUE_PATH, reviewId) + GOALS_SEGMENT, goalsPayload)
}

export async function submitReview(reviewId, notePayload) {
  return putData(buildRecordPath(REVIEW_QUEUE_PATH, reviewId) + SUBMIT_SEGMENT, notePayload)
}

export async function createReviewObservation(reviewId, observationPayload) {
  const observationsPath = buildRecordPath(REVIEW_QUEUE_PATH, reviewId) + OBSERVATIONS_SEGMENT
  return postData(observationsPath, observationPayload)
}

export async function updateReviewObservation(observationId, observationPayload) {
  return putData(buildRecordPath(QUEUE_OBSERVATIONS_PATH, observationId), observationPayload)
}

export async function deleteReviewObservation(observationId) {
  return deleteData(buildRecordPath(QUEUE_OBSERVATIONS_PATH, observationId))
}
