import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { normalizeSearchText } from '@/utils/studentSearch.js'

const NEUTRAL_CHIP_CLASS = 'bg-neutral-soft text-neutral'
const SUCCESS_CHIP_CLASS = 'bg-success-soft text-success'
const COPY_PREFIX = 'Copy of '
const COPY_NAME_MAX_LENGTH = 100
const STATUS_ACTIVE = 'active'
const STATUS_INACTIVE = 'inactive'

// mirrors the be ReviewTemplate seed scale
export const DEFAULT_SCALE_LABELS = Object.freeze(['Poor', 'Fair', 'Satisfactory', 'Very satisfactory', 'Outstanding'])

export const REVIEW_TEMPLATE_COLUMNS = Object.freeze(
  [
    { key: 'name', label: 'Template' },
    { key: 'applies_to', label: 'Applies to' },
    { key: 'criteria', label: 'Criteria' },
    { key: 'state', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

export function getTemplateStateChip(template) {
  if (template?.is_frozen === true) return { label: 'Frozen', colorClass: NEUTRAL_CHIP_CLASS }
  if (template?.is_active === false) return { label: 'Inactive', colorClass: NEUTRAL_CHIP_CLASS }
  return { label: 'Active', colorClass: SUCCESS_CHIP_CLASS }
}

function countCriteria(template) {
  if (!Array.isArray(template.sections)) return 0
  return template.sections.reduce((criteriaTotal, section) => criteriaTotal + (section.criteria?.length ?? 0), 0)
}

export function buildTemplateRows(templates) {
  if (!Array.isArray(templates)) return []
  return templates.map((template) => ({
    id: template.id,
    name: template.name,
    applies_to: template.applies_to ?? NO_VALUE_LABEL,
    appliesToText: template.applies_to ?? '',
    criteria: countCriteria(template),
    state: getTemplateStateChip(template),
    isActive: template.is_active !== false,
    actionRecord: { is_active: template.is_active !== false, is_used: template.is_frozen === true },
  }))
}

function matchesSearch(templateRow, searchText) {
  if (searchText === '') return true
  const haystack = normalizeSearchText(`${templateRow.name} ${templateRow.appliesToText}`).toLowerCase()
  return haystack.includes(searchText.toLowerCase())
}

function matchesStatus(templateRow, statusFilter) {
  if (statusFilter === STATUS_ACTIVE) return templateRow.isActive
  if (statusFilter === STATUS_INACTIVE) return !templateRow.isActive
  return true
}

export function filterTemplateRows(templateRows, templateFilters) {
  const searchText = normalizeSearchText(templateFilters?.search)
  return templateRows.filter(
    (templateRow) => matchesSearch(templateRow, searchText) && matchesStatus(templateRow, templateFilters?.status),
  )
}

export function buildTemplateDeleteMessage(template) {
  return `Delete the template "${template?.name}"? This cannot be undone.`
}

export function buildCopyName(template) {
  return `${COPY_PREFIX}${template?.name ?? ''}`.slice(0, COPY_NAME_MAX_LENGTH)
}
