import { EMPLOYEE_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const TAB_ONBOARDING = 'onboarding'
const SUCCESS_CHIP_CLASS = 'bg-success-soft text-success'
const WARNING_CHIP_CLASS = 'bg-warning-soft text-warning'
const DOT_SEPARATOR = ' · '

function freezeOptions(options) {
  return Object.freeze(options.map((option) => Object.freeze(option)))
}

function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze(column)))
}

// mirrors be OnboardingChecklistTemplateItem::KINDS
export const ONBOARDING_ITEM_KIND_OPTIONS = freezeOptions([
  { value: 'document', label: 'Document' },
  { value: 'government_id', label: 'Government ID' },
  { value: 'contract', label: 'Contract' },
  { value: 'card', label: 'Card' },
  { value: 'login', label: 'Login' },
  { value: 'orientation', label: 'Orientation' },
  { value: 'task', label: 'Task' },
])

export const CHECKLIST_STATUS_OPTIONS = freezeOptions([
  { value: 'pending', label: 'Pending items' },
  { value: 'complete', label: 'Complete' },
])

export const ONBOARDING_CHECKLIST_COLUMNS = freezeColumns([
  { key: 'employee', label: 'Employee' },
  { key: 'department', label: 'Department' },
  { key: 'template_name', label: 'Template' },
  { key: 'progress', label: 'Done' },
  { key: 'pending', label: 'Status' },
])

export const ONBOARDING_TEMPLATE_COLUMNS = freezeColumns([
  { key: 'name', label: 'Template' },
  { key: 'item_count', label: 'Items' },
  { key: 'is_default', label: 'Default' },
])

export function getChecklistItemChip(isDone) {
  if (isDone === true) return { label: 'Done', colorClass: SUCCESS_CHIP_CLASS }
  return { label: 'Pending', colorClass: WARNING_CHIP_CLASS }
}

export function buildChecklistSummary(checklist) {
  if (checklist?.pending_count === 0) return 'All items done'
  const itemCount = Array.isArray(checklist?.items) ? checklist.items.length : 0
  return `${checklist?.pending_count} of ${itemCount} items pending`
}

function getKindLabel(kind) {
  const matchedOption = ONBOARDING_ITEM_KIND_OPTIONS.find((option) => option.value === kind)
  return matchedOption ? matchedOption.label : String(kind)
}

function buildDoneText(item) {
  if (item.is_done !== true) return NO_VALUE_LABEL
  const doneOnText = typeof item.done_on === 'string' ? formatDisplayDate(item.done_on) : NO_VALUE_LABEL
  return `${doneOnText}${DOT_SEPARATOR}${item.done_by?.name ?? NO_VALUE_LABEL}`
}

export function buildChecklistItemRows(items) {
  if (!Array.isArray(items)) return []
  return items.map((item) => ({
    id: item.id,
    labelText: item.document_type ? `${item.label}${DOT_SEPARATOR}${item.document_type.name}` : item.label,
    kindText: getKindLabel(item.kind),
    isDone: item.is_done === true,
    chip: getChecklistItemChip(item.is_done),
    doneText: buildDoneText(item),
  }))
}

export function buildChecklistRows(checklists) {
  if (!Array.isArray(checklists)) return []
  return checklists.map((checklist) => ({
    id: checklist.id,
    employee: `${checklist.employee.employee_no}${DOT_SEPARATOR}${formatEmployeeName(checklist.employee)}`,
    department: checklist.employee.department ?? NO_VALUE_LABEL,
    template_name: checklist.template_name,
    progress: `${checklist.item_count - checklist.pending_count} / ${checklist.item_count}`,
    pendingChip: getChecklistItemChip(checklist.pending_count === 0),
    to: {
      name: EMPLOYEE_DETAIL_ROUTE_NAME,
      params: { employeeId: String(checklist.employee.id) },
      query: { tab: TAB_ONBOARDING },
    },
  }))
}

export function buildTemplateRows(templates) {
  if (!Array.isArray(templates)) return []
  return templates.map((template) => ({
    id: template.id,
    name: template.name,
    item_count: Array.isArray(template.items) ? template.items.length : 0,
    is_default: template.is_default === true,
  }))
}

export function buildTemplateDeleteMessage(template) {
  return `Delete the template "${template?.name}"? Checklists already created from it keep their items.`
}
