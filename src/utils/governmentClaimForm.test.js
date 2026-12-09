import { describe, it, expect } from 'vitest'
import {
  buildClaimLinesPayload,
  buildClaimPayload,
  buildEligibleRows,
  computeSelectedTotalCents,
  createGovernmentClaimForm,
  findClaimFormErrors,
  findLineReasonError,
  listEligibleStudentIds,
  mergeEditableStudents,
  toggleAllStudents,
  toggleStudentSelection,
} from '@/utils/governmentClaimForm.js'

const TODAY = '2026-12-09'

function buildEligible(studentId, amount) {
  return {
    student: { id: studentId, lrn: `L${studentId}`, first_name: 'Ana', middle_name: null, last_name: `Cruz${studentId}` },
    assessment_id: studentId * 10,
    government_amount: amount,
    reference_no: studentId === 1 ? 'VR-1' : null,
  }
}

const ELIGIBLE = [buildEligible(1, '9000.00'), buildEligible(2, '4500.50'), buildEligible(3, '9000.00')]

function buildForm(formOverrides) {
  return {
    ...createGovernmentClaimForm(TODAY, 2),
    programId: '3',
    selectedStudentIds: [1],
    ...formOverrides,
  }
}

describe('createGovernmentClaimForm', () => {
  it('turns the default school year id into a string and starts empty', () => {
    expect(createGovernmentClaimForm(TODAY, 2)).toEqual({
      schoolYearId: '2',
      programId: '',
      claimDate: TODAY,
      referenceNo: '',
      remarks: '',
      selectedStudentIds: [],
    })
    expect(createGovernmentClaimForm(TODAY, null).schoolYearId).toBe('')
  })
})

describe('selection', () => {
  it('preselects every eligible student, then toggles one and all', () => {
    expect(listEligibleStudentIds(ELIGIBLE)).toEqual([1, 2, 3])
    expect(listEligibleStudentIds(null)).toEqual([])
    expect(toggleStudentSelection([1, 2, 3], 2)).toEqual([1, 3])
    expect(toggleStudentSelection([1], 2)).toEqual([1, 2])
    expect(toggleAllStudents(ELIGIBLE, true)).toEqual([1, 2, 3])
    expect(toggleAllStudents(ELIGIBLE, false)).toEqual([])
  })
})

describe('eligible rows and total', () => {
  it('builds rows with the selected flag and totals the selected cents', () => {
    const eligibleRows = buildEligibleRows(ELIGIBLE, [1, 2])
    expect(eligibleRows[0]).toMatchObject({
      studentId: 1,
      studentName: 'Cruz1, Ana',
      lrn: 'L1',
      amountText: '₱9,000.00',
      referenceText: 'VR-1',
      isSelected: true,
    })
    expect(eligibleRows[2].isSelected).toBe(false)
    expect(computeSelectedTotalCents(ELIGIBLE, [1, 2])).toBe(1350050)
    expect(computeSelectedTotalCents(ELIGIBLE, [])).toBe(0)
  })
})

describe('mergeEditableStudents', () => {
  it('lists the claim lines first, then the eligible students not on the claim, without duplicates', () => {
    const claim = {
      lines: [
        { student: ELIGIBLE[1].student, current_assessment_id: 20, claimed_amount: '4000.00', reference_no: null },
      ],
    }
    const mergedStudents = mergeEditableStudents(claim, ELIGIBLE)
    expect(mergedStudents.map((mergedStudent) => mergedStudent.student.id)).toEqual([2, 1, 3])
    expect(mergedStudents[0].government_amount).toBe('4000.00')
  })
})

describe('findClaimFormErrors', () => {
  it('passes a valid form and accepts today but refuses tomorrow', () => {
    expect(findClaimFormErrors(buildForm({}), TODAY)).toEqual({})
    expect(findClaimFormErrors(buildForm({ claimDate: '2026-12-10' }), TODAY)).toEqual({
      claim_date: ['The claim date cannot be in the future.'],
    })
    expect(findClaimFormErrors(buildForm({ claimDate: 'x' }), TODAY).claim_date).toEqual(['Enter a valid date.'])
  })

  it('flags a missing year or program, long text and the student count bounds', () => {
    const missingErrors = findClaimFormErrors(buildForm({ schoolYearId: '', programId: '' }), TODAY)
    expect(missingErrors.school_year_id).toEqual(['Choose a school year.'])
    expect(missingErrors.discount_type_id).toEqual(['Choose a program.'])
    expect(findClaimFormErrors(buildForm({ referenceNo: 'a'.repeat(50) }), TODAY)).toEqual({})
    expect(findClaimFormErrors(buildForm({ referenceNo: 'a'.repeat(51) }), TODAY).reference_no).toBeDefined()
    expect(findClaimFormErrors(buildForm({ remarks: 'a'.repeat(500) }), TODAY)).toEqual({})
    expect(findClaimFormErrors(buildForm({ remarks: 'a'.repeat(501) }), TODAY).remarks).toBeDefined()
    expect(findClaimFormErrors(buildForm({ selectedStudentIds: [] }), TODAY).student_ids).toEqual(['Pick at least one student.'])
    const manyIds = Array.from({ length: 1001 }, (_, idIndex) => idIndex + 1)
    expect(findClaimFormErrors(buildForm({ selectedStudentIds: manyIds }), TODAY).student_ids).toEqual([
      'Pick at most 1,000 students per claim.',
    ])
    expect(findClaimFormErrors(buildForm({ selectedStudentIds: manyIds.slice(0, 1000) }), TODAY)).toEqual({})
  })
})

describe('payloads', () => {
  it('converts strings to numbers and blank optional text to null', () => {
    expect(buildClaimPayload(buildForm({ referenceNo: '  ', remarks: ' Note ', selectedStudentIds: [3, 1] }))).toEqual({
      school_year_id: 2,
      discount_type_id: 3,
      claim_date: TODAY,
      reference_no: null,
      remarks: 'Note',
      student_ids: [3, 1],
    })
    expect(buildClaimLinesPayload(buildForm({ selectedStudentIds: [2, 1] }))).toEqual({ student_ids: [2, 1] })
  })

  it('validates the line reason', () => {
    expect(findLineReasonError('  ')).toBe('Enter the reason.')
    expect(findLineReasonError('a'.repeat(501))).toBe('The reason must be at most 500 characters.')
    expect(findLineReasonError('Not enrolled')).toBe('')
  })
})
