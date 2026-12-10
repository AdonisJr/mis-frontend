import { describe, it, expect } from 'vitest'
import {
  applyReportFilterChange,
  applyReportGradeLevelChange,
  applyReportSchoolYearChange,
  buildMissingRequirementsParams,
  createMissingRequirementsFilters,
} from '@/utils/missingRequirementsSearch.js'

describe('missingRequirementsSearch', () => {
  it('starts with every filter empty and sends no params', () => {
    expect(createMissingRequirementsFilters()).toEqual({
      schoolYearId: '',
      termId: '',
      gradeLevelId: '',
      sectionId: '',
      requirementTypeId: '',
    })
    expect(buildMissingRequirementsParams(createMissingRequirementsFilters())).toEqual({})
  })

  it('turns string ids into numbers', () => {
    const requestParams = buildMissingRequirementsParams({
      schoolYearId: '2',
      termId: '5',
      gradeLevelId: '7',
      sectionId: '11',
      requirementTypeId: '9',
    })
    expect(requestParams).toEqual({
      school_year_id: 2,
      term_id: 5,
      grade_level_id: 7,
      section_id: 11,
      requirement_type_id: 9,
    })
  })

  it('omits invalid ids', () => {
    const requestParams = buildMissingRequirementsParams({
      schoolYearId: 'abc',
      termId: '0',
      gradeLevelId: '-3',
      sectionId: '1.5',
      requirementTypeId: '9',
    })
    expect(requestParams).toEqual({ requirement_type_id: 9 })
  })

  it('clears term and section when the school year changes', () => {
    const filters = { ...createMissingRequirementsFilters(), termId: '5', sectionId: '11', gradeLevelId: '7' }
    expect(applyReportSchoolYearChange(filters, '3')).toEqual({ ...filters, schoolYearId: '3', termId: '', sectionId: '' })
  })

  it('clears the section when the grade level changes', () => {
    const filters = { ...createMissingRequirementsFilters(), sectionId: '11', termId: '5' }
    expect(applyReportGradeLevelChange(filters, '8')).toEqual({ ...filters, gradeLevelId: '8', sectionId: '' })
  })

  it('changes term, section or requirement type one key at a time and ignores other keys', () => {
    const filters = createMissingRequirementsFilters()
    expect(applyReportFilterChange(filters, { key: 'termId', value: '5' }).termId).toBe('5')
    expect(applyReportFilterChange(filters, { key: 'sectionId', value: 11 }).sectionId).toBe('11')
    expect(applyReportFilterChange(filters, { key: 'requirementTypeId', value: '' }).requirementTypeId).toBe('')
    expect(applyReportFilterChange(filters, { key: 'schoolYearId', value: '2' })).toBe(filters)
  })
})
