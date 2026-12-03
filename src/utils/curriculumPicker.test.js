import { describe, it, expect } from 'vitest'
import {
  buildAddButtonLabel,
  buildAddEntryPayloads,
  buildAddingLabel,
  buildAddResultText,
  buildSelectAllLabel,
  buildSelectionSummary,
  filterSubjectsBySearch,
  findAddEntriesErrors,
  getSelectionState,
  groupSubjectsByType,
  keepAvailableIds,
  listSubjectIds,
  pickSelectedSubjects,
  SELECTION_ALL,
  SELECTION_NONE,
  SELECTION_SOME,
  sumWeeklyHoursText,
  toggleSubjectIds,
} from '@/utils/curriculumPicker.js'

const ENGLISH = { id: 1, code: 'ENG', name: 'English', type: 'jhs_learning_area', weekly_hours: '4.0' }
const ESP = { id: 2, code: 'ESP', name: 'Edukasyon sa Pagpapakatao', type: 'jhs_learning_area', weekly_hours: '2.0' }
const ORALCOM = { id: 3, code: 'ORALCOM', name: 'Oral Communication in Context', type: 'shs_core', weekly_hours: '4.0' }
const PR1 = { id: 4, code: 'PR1', name: 'Practical Research 1', type: 'shs_applied', weekly_hours: '4.0' }
const PEH1 = { id: 5, code: 'PEH1', name: 'Physical Education and Health 1', type: 'shs_core', weekly_hours: '0.5' }

describe('filterSubjectsBySearch', () => {
  it('matches code or name, ignoring case and outer spaces', () => {
    expect(filterSubjectsBySearch([ENGLISH, ESP], '  esp ')).toEqual([ESP])
    expect(filterSubjectsBySearch([ENGLISH, ESP], 'pagpa')).toEqual([ESP])
  })

  it('returns every subject for an empty search and [] for a non-array', () => {
    expect(filterSubjectsBySearch([ENGLISH, ESP], '')).toEqual([ENGLISH, ESP])
    expect(filterSubjectsBySearch(null, 'x')).toEqual([])
  })
})

describe('groupSubjectsByType', () => {
  it('groups in catalog order with labels and drops empty groups', () => {
    const subjectGroups = groupSubjectsByType([PR1, ORALCOM, PEH1])
    expect(subjectGroups.map((subjectGroup) => subjectGroup.label)).toEqual(['SHS core', 'SHS applied'])
    expect(subjectGroups[0].subjects).toEqual([ORALCOM, PEH1])
  })
})

describe('getSelectionState', () => {
  it('reports none, some and all', () => {
    expect(getSelectionState([], [1, 2])).toBe(SELECTION_NONE)
    expect(getSelectionState([1], [1, 2])).toBe(SELECTION_SOME)
    expect(getSelectionState([2, 1, 9], [1, 2])).toBe(SELECTION_ALL)
    expect(getSelectionState([1], [])).toBe(SELECTION_NONE)
  })
})

describe('toggleSubjectIds', () => {
  it('selects the rest when none or some are selected', () => {
    expect(toggleSubjectIds([], [1, 2])).toEqual([1, 2])
    expect(toggleSubjectIds([9, 1], [1, 2])).toEqual([9, 1, 2])
  })

  it('clears only these ids when all are selected', () => {
    expect(toggleSubjectIds([9, 1, 2], [1, 2])).toEqual([9])
  })
})

describe('keepAvailableIds', () => {
  it('drops ids that are no longer offered', () => {
    expect(keepAvailableIds([1, 2, 3], [ENGLISH, ORALCOM])).toEqual([1, 3])
  })
})

describe('sumWeeklyHoursText', () => {
  it('adds hours without float drift', () => {
    expect(sumWeeklyHoursText([ENGLISH, ESP, PEH1])).toBe('6.5')
  })
})

describe('pickSelectedSubjects', () => {
  it('keeps list order, not selection order', () => {
    expect(pickSelectedSubjects([ENGLISH, ESP, ORALCOM], [3, 1])).toEqual([ENGLISH, ORALCOM])
  })
})

describe('findAddEntriesErrors', () => {
  it('asks for at least one subject', () => {
    expect(findAddEntriesErrors([])).toEqual({ subject_ids: ['Choose at least one subject.'] })
    expect(findAddEntriesErrors([1])).toEqual({})
  })
})

describe('buildAddEntryPayloads', () => {
  it('gives each subject the next sort order in turn', () => {
    const addRule = { groupFields: { school_year_id: 1, grade_level_id: 4 }, usedSubjectIds: [], nextSortOrder: 3 }
    expect(buildAddEntryPayloads(addRule, [ENGLISH, ESP])).toEqual([
      { school_year_id: 1, grade_level_id: 4, subject_id: 1, sort_order: 3 },
      { school_year_id: 1, grade_level_id: 4, subject_id: 2, sort_order: 4 },
    ])
  })
})

describe('labels', () => {
  it('builds button, progress and select-all labels', () => {
    expect(buildAddButtonLabel(0)).toBe('Add subjects')
    expect(buildAddButtonLabel(1)).toBe('Add 1 subject')
    expect(buildAddButtonLabel(5)).toBe('Add 5 subjects')
    expect(buildAddingLabel(0, 5)).toBe('Adding 1 of 5…')
    expect(buildAddingLabel(5, 5)).toBe('Adding 5 of 5…')
    expect(buildSelectAllLabel(8, false)).toBe('Select all 8 subjects')
    expect(buildSelectAllLabel(2, true)).toBe('Select all 2 matches')
  })

  it('summarizes the selection and the add result', () => {
    expect(buildSelectionSummary(0, '0')).toBe('Nothing selected yet')
    expect(buildSelectionSummary(3, '10')).toBe('3 selected · 10 h per week')
    expect(buildAddResultText(3, [])).toBe('3 subjects added.')
    expect(buildAddResultText(1, [ESP, PR1])).toBe('1 subject added. Could not add ESP, PR1; they are still selected.')
  })

  it('lists ids', () => {
    expect(listSubjectIds([ENGLISH, ESP])).toEqual([1, 2])
    expect(listSubjectIds(null)).toEqual([])
  })
})
