import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze(column)))
}

export const DEPARTMENT_COLUMNS = freezeColumns([
  { key: 'name', label: 'Name' },
  { key: 'code', label: 'Code' },
  { key: 'head', label: 'Head' },
  { key: 'is_active', label: 'Status' },
])

export const POSITION_COLUMNS = freezeColumns([
  { key: 'title', label: 'Title' },
  { key: 'department', label: 'Department' },
  { key: 'is_active', label: 'Status' },
])

export const HR_DOCUMENT_TYPE_COLUMNS = freezeColumns([
  { key: 'name', label: 'Name' },
  { key: 'description', label: 'Description' },
  { key: 'is_active', label: 'Status' },
])

export function buildCatalogDeactivateMessage(recordLabel) {
  return `Deactivate ${recordLabel}? It leaves the pickers until reactivated; saved records are kept.`
}

export function buildCatalogReactivateMessage(recordLabel) {
  return `Reactivate ${recordLabel}? It returns to the pickers.`
}

export function buildCatalogDeleteMessage(recordLabel) {
  return `Delete ${recordLabel}? This cannot be undone.`
}

export function formatDepartmentHead(department) {
  const headName = formatEmployeeName(department?.head)
  return headName === '' ? NO_VALUE_LABEL : headName
}
