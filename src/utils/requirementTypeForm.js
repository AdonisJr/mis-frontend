import { toIdText, toRecordId } from '@/utils/sectionForm.js'

// mirrors the backend RequirementType::APPLIES_TO_VALUES
export const REQUIREMENT_APPLIES_TO_OPTIONS = Object.freeze([
  Object.freeze({ value: 'all', label: 'All students' }),
  Object.freeze({ value: 'new', label: 'New students' }),
  Object.freeze({ value: 'transferee', label: 'Transferees' }),
])

export const REQUIREMENT_TYPE_NAME_MAX_LENGTH = 150
export const REQUIREMENT_TYPE_CODE_MAX_LENGTH = 20
export const REQUIREMENT_TYPE_DESCRIPTION_MAX_LENGTH = 1000
export const DISPLAY_ORDER_MIN = 0
export const DISPLAY_ORDER_MAX = 9999

export const NAME_REQUIRED_MESSAGE = 'Name is required.'
export const NAME_TOO_LONG_MESSAGE = `Name must be ${REQUIREMENT_TYPE_NAME_MAX_LENGTH} characters or fewer.`
export const CODE_REQUIRED_MESSAGE = 'Code is required.'
export const CODE_TOO_LONG_MESSAGE = `Code must be ${REQUIREMENT_TYPE_CODE_MAX_LENGTH} characters or fewer.`
export const DESCRIPTION_TOO_LONG_MESSAGE = `Description must be ${REQUIREMENT_TYPE_DESCRIPTION_MAX_LENGTH} characters or fewer.`
export const APPLIES_TO_REQUIRED_MESSAGE = 'Choose who it applies to.'
export const DISPLAY_ORDER_MESSAGE = 'Display order must be a whole number from 0 to 9999.'

const APPLIES_TO_VALUES = REQUIREMENT_APPLIES_TO_OPTIONS.map((option) => option.value)
const WHOLE_NUMBER_PATTERN = /^\d+$/

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createEmptyRequirementTypeForm() {
  return {
    name: '',
    code: '',
    description: '',
    applies_to: 'all',
    grade_level_ids: [],
    is_required: true,
    display_order: '0',
  }
}

export function buildFormFromRequirementType(requirementType) {
  if (!isRecordObject(requirementType)) return createEmptyRequirementTypeForm()
  const gradeLevels = Array.isArray(requirementType.grade_levels) ? requirementType.grade_levels : []
  return {
    name: requirementType.name ?? '',
    code: requirementType.code ?? '',
    description: requirementType.description ?? '',
    applies_to: requirementType.applies_to ?? 'all',
    grade_level_ids: gradeLevels.map((gradeLevel) => toIdText(gradeLevel.id)).filter((levelId) => levelId !== ''),
    is_required: requirementType.is_required !== false,
    display_order: String(requirementType.display_order ?? 0),
  }
}

export function toggleGradeLevelId(gradeLevelIds, gradeLevelId) {
  const knownIds = Array.isArray(gradeLevelIds) ? gradeLevelIds : []
  const levelId = toIdText(gradeLevelId)
  if (levelId === '') return knownIds
  if (knownIds.includes(levelId)) return knownIds.filter((knownId) => knownId !== levelId)
  return [...knownIds, levelId]
}

function findTextErrors(formValues) {
  const textErrors = {}
  const nameText = toText(formValues?.name)
  const codeText = toText(formValues?.code)
  if (nameText === '') textErrors.name = [NAME_REQUIRED_MESSAGE]
  if (nameText.length > REQUIREMENT_TYPE_NAME_MAX_LENGTH) textErrors.name = [NAME_TOO_LONG_MESSAGE]
  if (codeText === '') textErrors.code = [CODE_REQUIRED_MESSAGE]
  if (codeText.length > REQUIREMENT_TYPE_CODE_MAX_LENGTH) textErrors.code = [CODE_TOO_LONG_MESSAGE]
  if (toText(formValues?.description).length > REQUIREMENT_TYPE_DESCRIPTION_MAX_LENGTH) {
    textErrors.description = [DESCRIPTION_TOO_LONG_MESSAGE]
  }
  return textErrors
}

function findChoiceErrors(formValues) {
  if (APPLIES_TO_VALUES.includes(formValues?.applies_to)) return {}
  return { applies_to: [APPLIES_TO_REQUIRED_MESSAGE] }
}

function findDisplayOrderErrors(formValues) {
  const orderText = toText(formValues?.display_order)
  const isWholeNumber = WHOLE_NUMBER_PATTERN.test(orderText)
  const orderNumber = Number(orderText)
  const isInRange = orderNumber >= DISPLAY_ORDER_MIN && orderNumber <= DISPLAY_ORDER_MAX
  return isWholeNumber && isInRange ? {} : { display_order: [DISPLAY_ORDER_MESSAGE] }
}

export function findRequirementTypeFormErrors(formValues) {
  return {
    ...findTextErrors(formValues),
    ...findChoiceErrors(formValues),
    ...findDisplayOrderErrors(formValues),
  }
}

function toSortedUniqueIds(gradeLevelIds) {
  const recordIds = (Array.isArray(gradeLevelIds) ? gradeLevelIds : []).map(toRecordId)
  return [...new Set(recordIds.filter((recordId) => recordId !== null))].sort((left, right) => left - right)
}

export function buildRequirementTypePayload(formValues) {
  const descriptionText = toText(formValues.description)
  return {
    name: toText(formValues.name),
    code: toText(formValues.code).toUpperCase(),
    description: descriptionText === '' ? null : descriptionText,
    applies_to: formValues.applies_to,
    grade_level_ids: toSortedUniqueIds(formValues.grade_level_ids),
    is_required: formValues.is_required === true,
    display_order: Number(toText(formValues.display_order)),
  }
}
