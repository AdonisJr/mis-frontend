import { EMPLOYMENT_TYPE_OPTIONS, getOptionLabel } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatDateOrDash } from '@/utils/thirteenthMonthDisplay.js'

export const SIGNATORY_NAME_MAX_LENGTH = 100
export const SIGNATORY_TITLE_MAX_LENGTH = 100
export const STILL_EMPLOYED_TEXT = 'is still employed'

const NAME_SEPARATOR = ' '

function toText(fieldValue) {
  return typeof fieldValue === 'string' ? fieldValue.trim() : ''
}

export function formatCertificateName(certificate) {
  return [certificate?.first_name, certificate?.middle_name, certificate?.last_name, certificate?.suffix]
    .map(toText)
    .filter((namePart) => namePart !== '')
    .join(NAME_SEPARATOR)
}

function toPhrase(fieldValue) {
  const fieldText = toText(fieldValue)
  return fieldText === '' ? NO_VALUE_LABEL : fieldText
}

function buildEmploymentTypePhrase(employmentType) {
  const typeLabel = getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, employmentType)
  return typeLabel === NO_VALUE_LABEL ? typeLabel : typeLabel.toLowerCase()
}

export function buildCertificateBody(certificate, schoolName) {
  const employeeText = `${formatCertificateName(certificate)} (${toPhrase(certificate?.employee_no)})`
  const roleText = `${toPhrase(certificate?.position_title)}, ${toPhrase(certificate?.department_name)}`
  const typeText = buildEmploymentTypePhrase(certificate?.employment_type)
  const hireText = formatDateOrDash(certificate?.hire_date)
  if (toText(certificate?.separation_date) === '') {
    return `This is to certify that ${employeeText} has been employed by ${schoolName} as ${roleText}, on a ${typeText} basis since ${hireText} and ${STILL_EMPLOYED_TEXT}.`
  }
  const separationText = formatDateOrDash(certificate.separation_date)
  return `This is to certify that ${employeeText} was employed by ${schoolName} as ${roleText}, on a ${typeText} basis from ${hireText} to ${separationText}.`
}

export function buildCertificateIssueText(certificate) {
  return `Issued on ${formatDateOrDash(certificate?.issue_date)}.`
}

export function buildSignatoryLines(signatoryForm) {
  return [toText(signatoryForm?.name), toText(signatoryForm?.title)]
}
