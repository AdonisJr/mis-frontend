import { REQUIREMENT_APPLIES_TO_OPTIONS } from '@/utils/requirementTypeForm.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze(column)))
}

export const REQUIREMENT_TYPE_COLUMNS = freezeColumns([
  { key: 'display_order', label: 'Order' },
  { key: 'code', label: 'Code' },
  { key: 'name', label: 'Name' },
  { key: 'applies_to', label: 'Applies to' },
  { key: 'grade_levels', label: 'Grade levels' },
  { key: 'is_required', label: 'Required' },
  { key: 'is_active', label: 'Status' },
])

export const ALL_LEVELS_TEXT = 'All levels'
const LEVEL_SEPARATOR = ', '
const REQUIRED_CHIP = Object.freeze({ label: 'Required', colorClass: 'bg-warning-soft text-warning' })
const OPTIONAL_CHIP = Object.freeze({ label: 'Optional', colorClass: 'bg-neutral-soft text-neutral' })
const ACTIVE_CHIP = Object.freeze({ label: 'Active', colorClass: 'bg-success-soft text-success' })
const INACTIVE_CHIP = Object.freeze({ label: 'Inactive', colorClass: 'bg-neutral-soft text-neutral' })

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function formatAppliesTo(appliesTo) {
  const matchedOption = REQUIREMENT_APPLIES_TO_OPTIONS.find((option) => option.value === appliesTo)
  if (matchedOption) return matchedOption.label
  return typeof appliesTo === 'string' && appliesTo !== '' ? appliesTo : NO_VALUE_LABEL
}

export function formatRequirementGradeLevels(requirementType) {
  const gradeLevels = requirementType?.grade_levels
  if (!Array.isArray(gradeLevels) || gradeLevels.length === 0) return ALL_LEVELS_TEXT
  return gradeLevels.map((gradeLevel) => gradeLevel.name).join(LEVEL_SEPARATOR)
}

export function getRequiredChip(isRequired) {
  return isRequired === true ? REQUIRED_CHIP : OPTIONAL_CHIP
}

export function getActiveChip(isActive) {
  return isActive === true ? ACTIVE_CHIP : INACTIVE_CHIP
}

export function buildRequirementTypeDeactivateMessage(requirementType) {
  if (!isRecordObject(requirementType)) return ''
  return `Deactivate ${requirementType.name}? It leaves every student's checklist until reactivated; saved records are kept.`
}

export function buildRequirementTypeReactivateMessage(requirementType) {
  if (!isRecordObject(requirementType)) return ''
  return `Reactivate ${requirementType.name}? It returns to the checklists it applies to.`
}

export function buildRequirementTypeDeleteMessage(requirementType) {
  if (!isRecordObject(requirementType)) return ''
  return `Delete the ${requirementType.name} requirement type? This cannot be undone.`
}

export function buildRequirementTypeOptionLabel(requirementType) {
  return `${requirementType?.code} — ${requirementType?.name}`
}
