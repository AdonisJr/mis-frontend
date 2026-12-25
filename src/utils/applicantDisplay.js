import { APPLICANT_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { formatTimestampDate } from '@/utils/assessmentDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatFileSize } from '@/utils/studentRequirementDisplay.js'

const MATCH_SEPARATOR = ' · '
const DETAIL_SEPARATOR = ' · '

function freezeOptions(options) {
  return Object.freeze(options.map((option) => Object.freeze(option)))
}

// mirrors be Applicant::SOURCES
export const APPLICANT_SOURCE_OPTIONS = freezeOptions([
  { value: 'walk_in', label: 'Walk-in' },
  { value: 'referral', label: 'Referral' },
  { value: 'online_post', label: 'Online post' },
])

export const PURGED_CHIP = Object.freeze({ label: 'Purged', colorClass: 'bg-neutral-soft text-neutral' })

// mirrors be DuplicateApplicantFinder match keys
export const MATCH_LABELS = Object.freeze({
  email: 'Same email',
  name_birth_date: 'Same name and birth date',
})

export const APPLICANT_COLUMNS = Object.freeze(
  [
    { key: 'name', label: 'Name' },
    { key: 'email', label: 'Email' },
    { key: 'contact', label: 'Contact' },
    { key: 'source', label: 'Source' },
    { key: 'created_at', label: 'Added' },
  ].map((column) => Object.freeze(column)),
)

function toDisplayText(fieldValue) {
  return typeof fieldValue === 'string' && fieldValue.trim() !== '' ? fieldValue : NO_VALUE_LABEL
}

function toDisplayDate(isoDate) {
  return typeof isoDate === 'string' && isoDate !== '' ? formatDisplayDate(isoDate) : NO_VALUE_LABEL
}

function getSourceLabel(source) {
  const matchedOption = APPLICANT_SOURCE_OPTIONS.find((option) => option.value === source)
  return matchedOption ? matchedOption.label : toDisplayText(source)
}

export function isPurgedApplicant(applicant) {
  return typeof applicant?.purged_at === 'string' && applicant.purged_at !== ''
}

export function formatApplicantName(applicant) {
  if (isPurgedApplicant(applicant)) return `Purged applicant #${applicant.id}`
  return formatEmployeeName(applicant)
}

export function buildApplicantRows(applicants) {
  if (!Array.isArray(applicants)) return []
  return applicants.map((applicant) => ({
    id: applicant.id,
    name: formatApplicantName(applicant),
    email: toDisplayText(applicant.email),
    contact: toDisplayText(applicant.contact),
    source: getSourceLabel(applicant.source),
    created_at: formatTimestampDate(applicant.created_at),
  }))
}

export function buildApplicantInfoItems(applicant) {
  return [
    { label: 'Email', value: toDisplayText(applicant.email) },
    { label: 'Contact', value: toDisplayText(applicant.contact) },
    { label: 'Address', value: toDisplayText(applicant.address) },
    { label: 'Source', value: getSourceLabel(applicant.source) },
    { label: 'Birth date', value: toDisplayDate(applicant.birth_date) },
  ]
}

export function formatResumeText(applicant) {
  if (typeof applicant?.file_name !== 'string' || applicant.file_name === '') return ''
  return `${applicant.file_name} (${formatFileSize(applicant.file_size)})`
}

function formatMatchText(matchedOn) {
  if (!Array.isArray(matchedOn)) return ''
  return matchedOn.map((matchKey) => MATCH_LABELS[matchKey] ?? matchKey).join(MATCH_SEPARATOR)
}

export function buildDuplicateWarningItems(duplicateWarnings) {
  if (!Array.isArray(duplicateWarnings)) return []
  return duplicateWarnings.map((duplicateWarning) => ({
    key: duplicateWarning.id,
    name: formatEmployeeName(duplicateWarning),
    detailText: [toDisplayText(duplicateWarning.email), toDisplayDate(duplicateWarning.birth_date)].join(DETAIL_SEPARATOR),
    matchText: formatMatchText(duplicateWarning.matched_on),
    to: { name: APPLICANT_DETAIL_ROUTE_NAME, params: { applicantId: String(duplicateWarning.id) } },
  }))
}

export function buildApplicantDeleteMessage(applicant) {
  return `Delete ${formatApplicantName(applicant)}? This also removes the stored resume.`
}
