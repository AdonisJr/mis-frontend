import { buildAddEntryPayload } from '@/utils/curriculumForm.js'
import { formatWeeklyHours, SUBJECT_TYPE_LABELS, SUBJECT_TYPES } from '@/utils/subjectDisplay.js'

export const SELECTION_ALL = 'all'
export const SELECTION_SOME = 'some'
export const SELECTION_NONE = 'none'

const SUBJECT_IDS_REQUIRED_MESSAGE = 'Choose at least one subject.'
const TENTHS_PER_HOUR = 10
const SINGLE_COUNT = 1

function toSearchKey(searchText) {
  return typeof searchText === 'string' ? searchText.trim().toLowerCase() : ''
}

function matchesSearch(subject, searchKey) {
  return [subject.code, subject.name].some((fieldValue) => String(fieldValue ?? '').toLowerCase().includes(searchKey))
}

// hours are summed in whole tenths, so 0.1 + 0.2 style float errors never reach the screen
function toHourTenths(weeklyHours) {
  const hours = Number(weeklyHours)
  return Number.isFinite(hours) ? Math.round(hours * TENTHS_PER_HOUR) : 0
}

function pluralizeSubjects(count) {
  return count === SINGLE_COUNT ? 'subject' : 'subjects'
}

export function filterSubjectsBySearch(subjects, searchText) {
  if (!Array.isArray(subjects)) return []
  const searchKey = toSearchKey(searchText)
  if (searchKey === '') return subjects
  return subjects.filter((subject) => matchesSearch(subject, searchKey))
}

export function groupSubjectsByType(subjects) {
  if (!Array.isArray(subjects)) return []
  return SUBJECT_TYPES.map((subjectType) => ({
    type: subjectType,
    label: SUBJECT_TYPE_LABELS[subjectType],
    subjects: subjects.filter((subject) => subject.type === subjectType),
  })).filter((subjectGroup) => subjectGroup.subjects.length > 0)
}

export function listSubjectIds(subjects) {
  return Array.isArray(subjects) ? subjects.map((subject) => subject.id) : []
}

export function getSelectionState(selectedIds, subjectIds) {
  if (!Array.isArray(subjectIds) || subjectIds.length === 0) return SELECTION_NONE
  const selectedCount = subjectIds.filter((subjectId) => selectedIds.includes(subjectId)).length
  if (selectedCount === 0) return SELECTION_NONE
  return selectedCount === subjectIds.length ? SELECTION_ALL : SELECTION_SOME
}

// a partly selected group selects the rest, like a spreadsheet header checkbox
export function toggleSubjectIds(selectedIds, subjectIds) {
  if (getSelectionState(selectedIds, subjectIds) === SELECTION_ALL) {
    return selectedIds.filter((selectedId) => !subjectIds.includes(selectedId))
  }
  return [...selectedIds, ...subjectIds.filter((subjectId) => !selectedIds.includes(subjectId))]
}

export function keepAvailableIds(selectedIds, subjects) {
  const availableIds = listSubjectIds(subjects)
  return selectedIds.filter((selectedId) => availableIds.includes(selectedId))
}

export function sumWeeklyHoursText(subjects) {
  if (!Array.isArray(subjects)) return formatWeeklyHours(0)
  const totalTenths = subjects.reduce((sum, subject) => sum + toHourTenths(subject.weekly_hours), 0)
  return formatWeeklyHours(totalTenths / TENTHS_PER_HOUR)
}

// list order, not click order, so the new rows land in the order the picker showed them
export function pickSelectedSubjects(subjects, selectedIds) {
  if (!Array.isArray(subjects)) return []
  return subjects.filter((subject) => selectedIds.includes(subject.id))
}

export function findAddEntriesErrors(selectedIds) {
  if (!Array.isArray(selectedIds) || selectedIds.length === 0) return { subject_ids: [SUBJECT_IDS_REQUIRED_MESSAGE] }
  return {}
}

export function buildAddEntryPayloads(addRule, subjects) {
  return subjects.map((subject, index) =>
    buildAddEntryPayload({ ...addRule, nextSortOrder: addRule.nextSortOrder + index }, String(subject.id)),
  )
}

export function buildAddButtonLabel(selectedCount) {
  if (selectedCount === 0) return 'Add subjects'
  return `Add ${selectedCount} ${pluralizeSubjects(selectedCount)}`
}

export function buildAddingLabel(doneCount, totalCount) {
  return `Adding ${Math.min(doneCount + 1, totalCount)} of ${totalCount}…`
}

export function buildSelectAllLabel(subjectCount, isFiltered) {
  const noun = isFiltered ? 'matches' : pluralizeSubjects(subjectCount)
  return `Select all ${subjectCount} ${noun}`
}

export function buildSelectionSummary(selectedCount, hoursText) {
  if (selectedCount === 0) return 'Nothing selected yet'
  return `${selectedCount} selected · ${hoursText} h per week`
}

export function buildAddResultText(addedCount, failedSubjects) {
  const addedText = `${addedCount} ${pluralizeSubjects(addedCount)} added.`
  if (failedSubjects.length === 0) return addedText
  const failedCodes = failedSubjects.map((subject) => subject.code).join(', ')
  return `${addedText} Could not add ${failedCodes}; they are still selected.`
}
