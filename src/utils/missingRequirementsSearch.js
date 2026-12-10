import { toIdText, toRecordId } from '@/utils/sectionForm.js'

const PARAM_BY_FILTER = Object.freeze({
  schoolYearId: 'school_year_id',
  termId: 'term_id',
  gradeLevelId: 'grade_level_id',
  sectionId: 'section_id',
  requirementTypeId: 'requirement_type_id',
})
const CHANGEABLE_FILTER_KEYS = Object.freeze(['termId', 'sectionId', 'requirementTypeId'])

export function createMissingRequirementsFilters() {
  return { schoolYearId: '', termId: '', gradeLevelId: '', sectionId: '', requirementTypeId: '' }
}

// selects give strings; only valid ids leave as numbers, so the API never answers 422
export function buildMissingRequirementsParams(filters) {
  const requestParams = {}
  for (const [filterKey, paramName] of Object.entries(PARAM_BY_FILTER)) {
    const recordId = toRecordId(filters?.[filterKey])
    if (recordId !== null) requestParams[paramName] = recordId
  }
  return requestParams
}

export function applyReportSchoolYearChange(filters, nextSchoolYearId) {
  return { ...filters, schoolYearId: toIdText(nextSchoolYearId), termId: '', sectionId: '' }
}

export function applyReportGradeLevelChange(filters, nextGradeLevelId) {
  return { ...filters, gradeLevelId: toIdText(nextGradeLevelId), sectionId: '' }
}

// filterChange = { key, value }
export function applyReportFilterChange(filters, filterChange) {
  if (!CHANGEABLE_FILTER_KEYS.includes(filterChange?.key)) return filters
  return { ...filters, [filterChange.key]: toIdText(filterChange.value) }
}
