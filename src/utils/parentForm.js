import { TEXT_MAX_LENGTH } from '@/utils/studentForm.js'

// mirrors the backend parent-student relationship values
export const PARENT_RELATIONSHIPS = Object.freeze(['Mother', 'Father', 'Guardian', 'Other'])
export const PARENT_RELATIONSHIP_OPTIONS = Object.freeze(
  PARENT_RELATIONSHIPS.map((relationship) => Object.freeze({ value: relationship, label: relationship })),
)

export const PARENT_LINK_MODE_EXISTING = 'existing'
export const PARENT_LINK_MODE_NEW = 'new'
export const MOBILE_NUMBER_INPUT_MAX_LENGTH = 16

export const MOBILE_NUMBER_REQUIRED_MESSAGE = 'Mobile number is required.'
export const MOBILE_NUMBER_FORMAT_MESSAGE = 'Enter an 11-digit mobile number starting with 09.'
export const NAME_REQUIRED_MESSAGE = 'Name is required.'
export const NAME_LENGTH_MESSAGE = `Name may not be longer than ${TEXT_MAX_LENGTH} characters.`
export const EMAIL_FORMAT_MESSAGE = 'Enter a valid email address.'
export const EMAIL_LENGTH_MESSAGE = `Email may not be longer than ${TEXT_MAX_LENGTH} characters.`
export const RELATIONSHIP_REQUIRED_MESSAGE = 'Relationship is required.'
export const RELATIONSHIP_INVALID_MESSAGE = 'Pick a relationship from the list.'
export const ALREADY_LINKED_MESSAGE = 'This parent is already linked to this student.'

const MOBILE_SEPARATOR_PATTERN = /[\s\-().]/g
const MOBILE_NUMBER_PATTERN = /^09\d{9}$/
const INTERNATIONAL_PLUS_PATTERN = /^\+639/
const INTERNATIONAL_PLUS_PREFIX_LENGTH = 3
const INTERNATIONAL_PATTERN = /^639\d{9}$/
const INTERNATIONAL_PREFIX_LENGTH = 2
const LOCAL_PREFIX = '0'
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function toText(textValue) {
  return typeof textValue === 'string' ? textValue : ''
}

export function normalizeMobileNumber(mobileText) {
  if (typeof mobileText !== 'string') return ''
  const strippedText = mobileText.replace(MOBILE_SEPARATOR_PATTERN, '')
  if (INTERNATIONAL_PLUS_PATTERN.test(strippedText)) {
    return `${LOCAL_PREFIX}${strippedText.slice(INTERNATIONAL_PLUS_PREFIX_LENGTH)}`
  }
  if (INTERNATIONAL_PATTERN.test(strippedText)) {
    return `${LOCAL_PREFIX}${strippedText.slice(INTERNATIONAL_PREFIX_LENGTH)}`
  }
  return strippedText
}

export function isValidMobileNumber(mobileNumber) {
  return typeof mobileNumber === 'string' && MOBILE_NUMBER_PATTERN.test(mobileNumber)
}

export function findMobileNumberError(mobileText) {
  if (isValidMobileNumber(normalizeMobileNumber(mobileText))) return ''
  if (toText(mobileText).trim() === '') return MOBILE_NUMBER_REQUIRED_MESSAGE
  return MOBILE_NUMBER_FORMAT_MESSAGE
}

export function createEmptyParentLinkForm() {
  return { name: '', mobile_number: '', email: '', relationship: '' }
}

function matchRelationship(relationshipText) {
  const lowerText = toText(relationshipText).trim().toLowerCase()
  return PARENT_RELATIONSHIPS.find((relationship) => relationship.toLowerCase() === lowerText) ?? ''
}

export function buildParentFormFromGuardian(student) {
  const parentForm = createEmptyParentLinkForm()
  if (student === null || typeof student !== 'object') return parentForm
  const guardianMobile = normalizeMobileNumber(student.guardian_contact)
  parentForm.name = toText(student.guardian_name).trim()
  parentForm.mobile_number = isValidMobileNumber(guardianMobile) ? guardianMobile : ''
  parentForm.relationship = matchRelationship(student.guardian_relationship)
  return parentForm
}

function findRelationshipError(relationshipText) {
  if (toText(relationshipText) === '') return RELATIONSHIP_REQUIRED_MESSAGE
  if (!PARENT_RELATIONSHIPS.includes(relationshipText)) return RELATIONSHIP_INVALID_MESSAGE
  return ''
}

function findNameError(nameText) {
  const trimmedName = toText(nameText).trim()
  if (trimmedName === '') return NAME_REQUIRED_MESSAGE
  if (trimmedName.length > TEXT_MAX_LENGTH) return NAME_LENGTH_MESSAGE
  return ''
}

function findEmailError(emailText) {
  const trimmedEmail = toText(emailText).trim()
  if (trimmedEmail === '') return ''
  if (!EMAIL_PATTERN.test(trimmedEmail)) return EMAIL_FORMAT_MESSAGE
  if (trimmedEmail.length > TEXT_MAX_LENGTH) return EMAIL_LENGTH_MESSAGE
  return ''
}

function addFieldError(fieldErrors, fieldKey, message) {
  if (message === '') return
  fieldErrors[fieldKey] = [message]
}

export function findParentLinkFormErrors(formValues, linkMode) {
  const fieldErrors = {}
  addFieldError(fieldErrors, 'mobile_number', findMobileNumberError(formValues?.mobile_number))
  addFieldError(fieldErrors, 'relationship', findRelationshipError(formValues?.relationship))
  if (linkMode !== PARENT_LINK_MODE_NEW) return fieldErrors
  addFieldError(fieldErrors, 'name', findNameError(formValues?.name))
  addFieldError(fieldErrors, 'email', findEmailError(formValues?.email))
  return fieldErrors
}

export function buildCreateParentPayload(formValues, studentId) {
  const trimmedEmail = toText(formValues.email).trim()
  return {
    name: toText(formValues.name).trim(),
    mobile_number: normalizeMobileNumber(formValues.mobile_number),
    email: trimmedEmail === '' ? null : trimmedEmail,
    student_id: studentId,
    relationship: formValues.relationship,
  }
}

export function pickParentByMobileNumber(parents, mobileNumber) {
  if (!Array.isArray(parents)) return null
  return parents.find((parent) => parent.mobile_number === mobileNumber) ?? null
}

export function isParentAlreadyLinked(linkedParents, parentId) {
  return Array.isArray(linkedParents) && linkedParents.some((linkedParent) => linkedParent.id === parentId)
}
