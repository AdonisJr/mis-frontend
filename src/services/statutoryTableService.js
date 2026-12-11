import http from '@/services/http.js'

const STATUTORY_TABLES_PATH = '/hr/statutory-tables'
const PREVIEW_PATH = '/hr/statutory-tables/preview'
const CONTRIBUTION_TIMINGS_PATH = '/hr/contribution-timings'
const ACTIVATE_SEGMENT = '/activate'
const INVALID_VERSION_ID_MESSAGE = 'A valid statutory table version id is required.'

function assertVersionId(versionId) {
  if (Number.isInteger(versionId) && versionId > 0) return
  throw new Error(INVALID_VERSION_ID_MESSAGE)
}

function buildVersionPath(versionId) {
  assertVersionId(versionId)
  return `${STATUTORY_TABLES_PATH}/${versionId}`
}

export async function fetchStatutoryTables(versionListParams) {
  const response = await http.get(STATUTORY_TABLES_PATH, { params: versionListParams })
  return response.data
}

export async function fetchStatutoryTable(versionId) {
  const response = await http.get(buildVersionPath(versionId))
  return response.data
}

export async function createStatutoryTable(copyPayload) {
  const response = await http.post(STATUTORY_TABLES_PATH, copyPayload)
  return response.data
}

export async function updateStatutoryTable(versionId, versionPayload) {
  const response = await http.put(buildVersionPath(versionId), versionPayload)
  return response.data
}

export async function deleteStatutoryTable(versionId) {
  const response = await http.delete(buildVersionPath(versionId))
  return response.data
}

export async function activateStatutoryTable(versionId) {
  const response = await http.put(buildVersionPath(versionId) + ACTIVATE_SEGMENT)
  return response.data
}

export async function previewStatutoryContributions(previewPayload) {
  const response = await http.post(PREVIEW_PATH, previewPayload)
  return response.data
}

export async function fetchContributionTimings() {
  const response = await http.get(CONTRIBUTION_TIMINGS_PATH)
  return response.data
}

export async function updateContributionTimings(timingPayload) {
  const response = await http.put(CONTRIBUTION_TIMINGS_PATH, timingPayload)
  return response.data
}
