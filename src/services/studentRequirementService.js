import http from '@/services/http.js'

const STUDENTS_PATH = '/students'
const REQUIREMENTS_SEGMENT = '/requirements'
const FILE_SEGMENT = '/file'
const FILE_FIELD = 'file'
const BLOB_RESPONSE_TYPE = 'blob'
const INVALID_STUDENT_ID_MESSAGE = 'A valid student id is required.'
const INVALID_REQUIREMENT_TYPE_ID_MESSAGE = 'A valid requirement type id is required.'
const MISSING_FILE_MESSAGE = 'Choose a file to upload.'

function isRecordId(recordId) {
  return Number.isInteger(recordId) && recordId > 0
}

function buildRequirementsPath(studentId) {
  if (!isRecordId(studentId)) throw new Error(INVALID_STUDENT_ID_MESSAGE)
  return `${STUDENTS_PATH}/${studentId}${REQUIREMENTS_SEGMENT}`
}

// requirementRef = { studentId, requirementTypeId }
function buildRequirementItemPath(requirementRef) {
  const requirementsPath = buildRequirementsPath(requirementRef?.studentId)
  if (!isRecordId(requirementRef.requirementTypeId)) throw new Error(INVALID_REQUIREMENT_TYPE_ID_MESSAGE)
  return `${requirementsPath}/${requirementRef.requirementTypeId}`
}

export async function fetchStudentRequirements(studentId) {
  const response = await http.get(buildRequirementsPath(studentId))
  return response.data
}

export async function updateStudentRequirement(requirementRef, requirementPayload) {
  const response = await http.put(buildRequirementItemPath(requirementRef), requirementPayload)
  return response.data
}

export async function uploadStudentRequirementFile(requirementRef, requirementFile) {
  const filePath = buildRequirementItemPath(requirementRef) + FILE_SEGMENT
  if (!(requirementFile instanceof Blob)) throw new Error(MISSING_FILE_MESSAGE)
  const fileForm = new FormData()
  fileForm.append(FILE_FIELD, requirementFile)
  const response = await http.post(filePath, fileForm)
  return response.data
}

export async function deleteStudentRequirementFile(requirementRef) {
  const response = await http.delete(buildRequirementItemPath(requirementRef) + FILE_SEGMENT)
  return response.data
}

export async function fetchStudentRequirementFile(requirementRef) {
  const response = await http.get(buildRequirementItemPath(requirementRef) + FILE_SEGMENT, {
    responseType: BLOB_RESPONSE_TYPE,
  })
  return response.data
}
