import http from '@/services/http.js'

const GOVERNMENT_CLAIMS_PATH = '/government-claims'
const GOVERNMENT_PROGRAMS_PATH = '/government-claims/programs'
const ELIGIBLE_STUDENTS_PATH = '/government-claims/eligible-students'
const GOVERNMENT_COLLECTIONS_PATH = '/government-collections'
const CLAIM_LINES_PATH = '/government-claim-lines'
const LINES_SEGMENT = '/lines'
const SUBMIT_SEGMENT = '/submit'
const CANCEL_SEGMENT = '/cancel'
const COLLECTIONS_SEGMENT = '/collections'
const VOID_SEGMENT = '/void'
const DISALLOW_SEGMENT = '/disallow'
const UNDO_DISALLOWANCE_SEGMENT = '/undo-disallowance'
const INVALID_CLAIM_ID_MESSAGE = 'A valid government claim id is required.'
const INVALID_COLLECTION_ID_MESSAGE = 'A valid government collection id is required.'
const INVALID_LINE_ID_MESSAGE = 'A valid claim line id is required.'

function assertRecordId(recordId, message) {
  if (!Number.isInteger(recordId) || recordId <= 0) {
    throw new Error(message)
  }
}

function buildClaimPath(claimId) {
  assertRecordId(claimId, INVALID_CLAIM_ID_MESSAGE)
  return `${GOVERNMENT_CLAIMS_PATH}/${claimId}`
}

function buildCollectionPath(collectionId) {
  assertRecordId(collectionId, INVALID_COLLECTION_ID_MESSAGE)
  return `${GOVERNMENT_COLLECTIONS_PATH}/${collectionId}`
}

function buildClaimLinePath(lineId) {
  assertRecordId(lineId, INVALID_LINE_ID_MESSAGE)
  return `${CLAIM_LINES_PATH}/${lineId}`
}

export async function fetchGovernmentPrograms() {
  const response = await http.get(GOVERNMENT_PROGRAMS_PATH)
  return response.data
}

export async function fetchGovernmentClaims(claimListParams) {
  const response = await http.get(GOVERNMENT_CLAIMS_PATH, { params: claimListParams })
  return response.data
}

export async function fetchEligibleStudents(eligibleParams) {
  const response = await http.get(ELIGIBLE_STUDENTS_PATH, { params: eligibleParams })
  return response.data
}

export async function fetchGovernmentClaim(claimId) {
  const response = await http.get(buildClaimPath(claimId))
  return response.data
}

export async function createGovernmentClaim(claimPayload) {
  const response = await http.post(GOVERNMENT_CLAIMS_PATH, claimPayload)
  return response.data
}

export async function updateGovernmentClaimLines(claimId, linesPayload) {
  const response = await http.put(buildClaimPath(claimId) + LINES_SEGMENT, linesPayload)
  return response.data
}

export async function submitGovernmentClaim(claimId) {
  const response = await http.put(buildClaimPath(claimId) + SUBMIT_SEGMENT)
  return response.data
}

export async function cancelGovernmentClaim(claimId) {
  const response = await http.put(buildClaimPath(claimId) + CANCEL_SEGMENT)
  return response.data
}

export async function recordGovernmentCollection(claimId, collectionPayload) {
  const response = await http.post(buildClaimPath(claimId) + COLLECTIONS_SEGMENT, collectionPayload)
  return response.data
}

export async function voidGovernmentCollection(collectionId, voidPayload) {
  const response = await http.put(buildCollectionPath(collectionId) + VOID_SEGMENT, voidPayload)
  return response.data
}

export async function disallowClaimLine(lineId, reasonPayload) {
  const response = await http.put(buildClaimLinePath(lineId) + DISALLOW_SEGMENT, reasonPayload)
  return response.data
}

export async function undoClaimLineDisallowance(lineId, reasonPayload) {
  const response = await http.put(buildClaimLinePath(lineId) + UNDO_DISALLOWANCE_SEGMENT, reasonPayload)
  return response.data
}
