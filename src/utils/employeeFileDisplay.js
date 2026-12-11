import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatFileSize } from '@/utils/studentRequirementDisplay.js'

function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze(column)))
}

export const EMPLOYEE_DOCUMENT_COLUMNS = freezeColumns([
  { key: 'document_type', label: 'Type' },
  { key: 'issue_date', label: 'Issued' },
  { key: 'expiry_date', label: 'Expires' },
  { key: 'file', label: 'File' },
  { key: 'remarks', label: 'Remarks' },
])

export const EMPLOYMENT_CONTRACT_COLUMNS = freezeColumns([
  { key: 'contract_type', label: 'Type' },
  { key: 'period', label: 'Period' },
  { key: 'position', label: 'Position' },
  { key: 'rate_at_signing', label: 'Rate at signing' },
  { key: 'file', label: 'File' },
])

export const EXPIRING_CONTRACT_COLUMNS = freezeColumns([
  { key: 'employee', label: 'Employee' },
  { key: 'contract_type', label: 'Type' },
  { key: 'period', label: 'Period' },
  { key: 'position', label: 'Position' },
])

export const EXPIRING_DAYS_OPTIONS = Object.freeze([
  Object.freeze({ value: '30', label: 'Next 30 days' }),
  Object.freeze({ value: '60', label: 'Next 60 days' }),
])

export const OPEN_ENDED_LABEL = 'Open-ended'
const PERIOD_SEPARATOR = ' to '

export function formatContractPeriod(contract) {
  const startText = contract?.start_date ? formatDisplayDate(contract.start_date) : NO_VALUE_LABEL
  const endText = contract?.end_date ? formatDisplayDate(contract.end_date) : OPEN_ENDED_LABEL
  return `${startText}${PERIOD_SEPARATOR}${endText}`
}

export function formatFileCell(fileRecord) {
  if (typeof fileRecord?.file_name !== 'string' || fileRecord.file_name === '') return NO_VALUE_LABEL
  return `${fileRecord.file_name} (${formatFileSize(fileRecord.file_size)})`
}

export function buildDocumentDeleteMessage(employeeDocument) {
  return `Delete the ${employeeDocument?.document_type?.name} document ${employeeDocument?.file_name}? This cannot be undone.`
}

export function buildContractDeleteMessage(contract) {
  return `Delete the ${formatContractPeriod(contract)} contract (${contract?.file_name})? This cannot be undone.`
}
