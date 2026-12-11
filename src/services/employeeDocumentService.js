import http from '@/services/http.js'

const HR_EMPLOYEES_PATH = '/hr/employees'
const DOCUMENTS_SEGMENT = '/documents'
const DOCUMENTS_PATH = '/hr/documents'
const FILE_SEGMENT = '/file'
const FILE_FIELD = 'file'
const BLOB_RESPONSE_TYPE = 'blob'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_DOCUMENT_ID_MESSAGE = 'A valid document id is required.'
const MISSING_FILE_MESSAGE = 'Choose a file to upload.'
const OPTIONAL_FIELDS = ['issue_date', 'expiry_date', 'remarks']

function isRecordId(recordId) {
  return Number.isInteger(recordId) && recordId > 0
}

function buildEmployeeDocumentsPath(employeeId) {
  if (!isRecordId(employeeId)) throw new Error(INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${DOCUMENTS_SEGMENT}`
}

function buildDocumentPath(documentId) {
  if (!isRecordId(documentId)) throw new Error(INVALID_DOCUMENT_ID_MESSAGE)
  return `${DOCUMENTS_PATH}/${documentId}`
}

function buildDocumentFormData(documentForm) {
  const formData = new FormData()
  formData.append('hr_document_type_id', documentForm.hr_document_type_id)
  OPTIONAL_FIELDS.filter((fieldKey) => documentForm[fieldKey] !== null && documentForm[fieldKey] !== undefined).forEach(
    (fieldKey) => formData.append(fieldKey, documentForm[fieldKey]),
  )
  formData.append(FILE_FIELD, documentForm.file)
  return formData
}

export async function fetchEmployeeDocuments(employeeId) {
  const response = await http.get(buildEmployeeDocumentsPath(employeeId))
  return response.data
}

export async function uploadEmployeeDocument(employeeId, documentForm) {
  const documentsPath = buildEmployeeDocumentsPath(employeeId)
  if (!(documentForm?.file instanceof Blob)) throw new Error(MISSING_FILE_MESSAGE)
  const response = await http.post(documentsPath, buildDocumentFormData(documentForm))
  return response.data
}

export async function deleteEmployeeDocument(documentId) {
  const response = await http.delete(buildDocumentPath(documentId))
  return response.data
}

export async function fetchEmployeeDocumentFile(documentId) {
  const response = await http.get(buildDocumentPath(documentId) + FILE_SEGMENT, {
    responseType: BLOB_RESPONSE_TYPE,
  })
  return response.data
}
