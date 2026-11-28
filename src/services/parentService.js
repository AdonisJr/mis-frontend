import http from '@/services/http.js'

const PARENTS_PATH = '/parents'
const STUDENTS_PATH = '/students'
const STUDENT_PARENTS_SEGMENT = '/parents'
const INVALID_PARENT_ID_MESSAGE = 'A valid parent id is required.'
const INVALID_STUDENT_ID_MESSAGE = 'A valid student id is required.'

function assertParentId(parentId) {
  if (Number.isInteger(parentId) && parentId > 0) return
  throw new Error(INVALID_PARENT_ID_MESSAGE)
}

function assertStudentId(studentId) {
  if (Number.isInteger(studentId) && studentId > 0) return
  throw new Error(INVALID_STUDENT_ID_MESSAGE)
}

function buildParentPath(parentId) {
  assertParentId(parentId)
  return `${PARENTS_PATH}/${parentId}`
}

function buildStudentParentsPath(studentId) {
  assertStudentId(studentId)
  return `${STUDENTS_PATH}/${studentId}${STUDENT_PARENTS_SEGMENT}`
}

export async function fetchParents(parentListParams) {
  const response = await http.get(PARENTS_PATH, { params: parentListParams })
  return response.data
}

export async function createParent(parentPayload) {
  const response = await http.post(PARENTS_PATH, parentPayload)
  return response.data
}

export async function resetParentPassword(parentId) {
  const response = await http.put(`${buildParentPath(parentId)}/password`)
  return response.data
}

export async function deactivateParent(parentId) {
  const response = await http.put(`${buildParentPath(parentId)}/deactivate`)
  return response.data
}

export async function reactivateParent(parentId) {
  const response = await http.put(`${buildParentPath(parentId)}/reactivate`)
  return response.data
}

export async function fetchStudentParents(studentId) {
  const response = await http.get(buildStudentParentsPath(studentId))
  return response.data
}

export async function linkStudentParent(studentId, linkPayload) {
  const response = await http.post(buildStudentParentsPath(studentId), linkPayload)
  return response.data
}

export async function unlinkStudentParent(studentId, parentId) {
  const studentParentsPath = buildStudentParentsPath(studentId)
  assertParentId(parentId)
  const response = await http.delete(`${studentParentsPath}/${parentId}`)
  return response.data
}
