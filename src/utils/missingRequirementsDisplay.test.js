import { describe, it, expect } from 'vitest'
import {
  MISSING_REQUIREMENTS_COLUMNS,
  buildMissingRequirementRows,
  buildMissingRequirementsSummary,
  buildPrintItemsFromLabels,
} from '@/utils/missingRequirementsDisplay.js'

const STUDENT = { id: 4, lrn: '136512340001', first_name: 'Andrea', middle_name: 'Santos', last_name: 'Dela Cruz', admission_type: 'transferee' }
const ENROLLMENT = {
  id: 8,
  section: { id: 11, name: 'Rizal' },
  grade_level: { id: 7, name: 'Grade 7', stage: 'jhs' },
  term: { id: 5, term_number: 1, label: 'Term 1' },
}
const PENDING = [
  { id: 9, name: 'PSA Birth Certificate', code: 'PSA' },
  { id: 10, name: 'Form 137', code: 'F137' },
]

describe('missingRequirementsDisplay', () => {
  it('has the eight column keys in order', () => {
    expect(MISSING_REQUIREMENTS_COLUMNS.map((column) => column.key)).toEqual([
      'lrn',
      'student',
      'admission_type',
      'grade_level',
      'section',
      'term',
      'pending_requirements',
      'pending_count',
    ])
  })

  it('builds the row texts and joins the pending names', () => {
    const rows = buildMissingRequirementRows({
      rows: [{ student: STUDENT, enrollment: ENROLLMENT, pending_requirements: PENDING, pending_count: 2 }],
    })
    expect(rows).toEqual([
      {
        key: 4,
        lrn: '136512340001',
        studentName: 'Dela Cruz, Andrea S.',
        admissionText: 'Transferee',
        gradeLevelText: 'Grade 7',
        sectionText: 'Rizal',
        termText: 'Term 1',
        pendingText: 'PSA Birth Certificate, Form 137',
        pendingCount: 2,
      },
    ])
  })

  it('says Not enrolled for a null enrollment and Whole year for a null term', () => {
    const [notEnrolled] = buildMissingRequirementRows({
      rows: [{ student: STUDENT, enrollment: null, pending_requirements: PENDING, pending_count: 2 }],
    })
    expect([notEnrolled.gradeLevelText, notEnrolled.sectionText]).toEqual(['Not enrolled', 'Not enrolled'])
    const [wholeYear] = buildMissingRequirementRows({
      rows: [{ student: STUDENT, enrollment: { ...ENROLLMENT, term: null }, pending_requirements: [], pending_count: 0 }],
    })
    expect(wholeYear.termText).toBe('Whole year')
  })

  it('returns no rows for a null report', () => {
    expect(buildMissingRequirementRows(null)).toEqual([])
  })

  it('fills the print items, with All for a blank label', () => {
    const printItems = buildPrintItemsFromLabels({ schoolYear: '2026-2027', term: 'Term 1', gradeLevel: '', requirementType: '' })
    expect(printItems.map((printItem) => [printItem.label, printItem.text])).toEqual([
      ['School year', '2026-2027'],
      ['Term', 'Term 1'],
      ['Grade level', 'All'],
      ['Section', 'All'],
      ['Requirement', 'All'],
    ])
  })

  it('words the summary', () => {
    expect(buildMissingRequirementsSummary(new Array(12).fill({}))).toBe('12 students with missing requirements')
    expect(buildMissingRequirementsSummary([{}])).toBe('1 student with missing requirements')
    expect(buildMissingRequirementsSummary([])).toBe('0 students with missing requirements')
  })
})
