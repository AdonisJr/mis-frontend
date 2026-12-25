import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { SEX_OPTIONS, formatEmployeeName, getOptionLabel } from '@/utils/hrEmployeeDisplay.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors be EmployeeDependent::RELATIONSHIPS
export const DEPENDENT_RELATIONSHIP_OPTIONS = freezeEntries([
  { value: 'spouse', label: 'Spouse' },
  { value: 'child', label: 'Child' },
  { value: 'parent', label: 'Parent' },
  { value: 'sibling', label: 'Sibling' },
])

export const COVERED_CHIP = Object.freeze({ label: 'Covered', colorClass: 'bg-success-soft text-success' })
export const COVERED_DELETE_CAPTION = 'Covered by an enrollment in force'

export const DEPENDENT_COLUMNS = freezeEntries([
  { key: 'name', label: 'Name' },
  { key: 'relationship', label: 'Relationship' },
  { key: 'birth_date', label: 'Birth date' },
  { key: 'sex', label: 'Sex' },
  { key: 'pwd', label: 'PWD' },
  { key: 'coverage', label: 'Coverage' },
])

export function getRelationshipLabel(relationship) {
  return getOptionLabel(DEPENDENT_RELATIONSHIP_OPTIONS, relationship)
}

export function formatDependentName(dependent) {
  return formatEmployeeName(dependent)
}

export function buildDependentRows(dependents) {
  if (!Array.isArray(dependents)) return []
  return dependents.map((dependent) => ({
    id: dependent.id,
    name: formatDependentName(dependent),
    relationship: getRelationshipLabel(dependent.relationship),
    birth_date: formatDisplayDate(dependent.birth_date),
    sex: getOptionLabel(SEX_OPTIONS, dependent.sex),
    pwd: dependent.is_pwd === true ? 'Yes' : 'No',
    coverage: dependent.is_covered === true ? COVERED_CHIP : null,
    record: dependent,
  }))
}

export function buildDependentDeleteMessage(dependent) {
  if (!dependent) return ''
  return `Delete ${formatDependentName(dependent)}? This cannot be undone.`
}
