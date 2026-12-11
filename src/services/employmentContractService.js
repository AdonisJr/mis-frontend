import http from '@/services/http.js'

const HR_EMPLOYEES_PATH = '/hr/employees'
const CONTRACTS_SEGMENT = '/contracts'
const CONTRACTS_PATH = '/hr/contracts'
const EXPIRING_CONTRACTS_PATH = '/hr/contracts/expiring'
const FILE_SEGMENT = '/file'
const FILE_FIELD = 'file'
const BLOB_RESPONSE_TYPE = 'blob'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_CONTRACT_ID_MESSAGE = 'A valid contract id is required.'
const MISSING_FILE_MESSAGE = 'Choose a file to upload.'
const REQUIRED_FIELDS = ['contract_type', 'start_date', 'rate_at_signing']
const OPTIONAL_FIELDS = ['end_date', 'position_id', 'remarks']

function isRecordId(recordId) {
  return Number.isInteger(recordId) && recordId > 0
}

function buildEmployeeContractsPath(employeeId) {
  if (!isRecordId(employeeId)) throw new Error(INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${CONTRACTS_SEGMENT}`
}

function buildContractPath(contractId) {
  if (!isRecordId(contractId)) throw new Error(INVALID_CONTRACT_ID_MESSAGE)
  return `${CONTRACTS_PATH}/${contractId}`
}

function buildContractFormData(contractForm) {
  const formData = new FormData()
  REQUIRED_FIELDS.forEach((fieldKey) => formData.append(fieldKey, contractForm[fieldKey]))
  OPTIONAL_FIELDS.filter((fieldKey) => contractForm[fieldKey] !== null && contractForm[fieldKey] !== undefined).forEach(
    (fieldKey) => formData.append(fieldKey, contractForm[fieldKey]),
  )
  formData.append(FILE_FIELD, contractForm.file)
  return formData
}

export async function fetchEmploymentContracts(employeeId) {
  const response = await http.get(buildEmployeeContractsPath(employeeId))
  return response.data
}

export async function createEmploymentContract(employeeId, contractForm) {
  const contractsPath = buildEmployeeContractsPath(employeeId)
  if (!(contractForm?.file instanceof Blob)) throw new Error(MISSING_FILE_MESSAGE)
  const response = await http.post(contractsPath, buildContractFormData(contractForm))
  return response.data
}

export async function deleteEmploymentContract(contractId) {
  const response = await http.delete(buildContractPath(contractId))
  return response.data
}

export async function fetchEmploymentContractFile(contractId) {
  const response = await http.get(buildContractPath(contractId) + FILE_SEGMENT, {
    responseType: BLOB_RESPONSE_TYPE,
  })
  return response.data
}

export async function fetchExpiringContracts(expiringParams) {
  const response = await http.get(EXPIRING_CONTRACTS_PATH, { params: expiringParams })
  return response.data
}
