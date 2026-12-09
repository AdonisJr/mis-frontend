import { describe, it, expect } from 'vitest'
import {
  buildCancelClaimConfirmText,
  buildChangedAfterClaimText,
  buildClaimLineRows,
  buildClaimPrintRows,
  buildClaimPrintTotalText,
  buildClaimRows,
  buildClaimTotalItems,
  buildCollectionRows,
  buildSubmitClaimConfirmText,
  getClaimLineStatusChip,
  getClaimStatusChip,
  listProgramOptions,
  readClaimActions,
} from '@/utils/governmentClaimDisplay.js'

const STUDENT = { id: 1, lrn: '1234', first_name: 'Ana', middle_name: 'Lopez', last_name: 'Cruz' }

function buildLine(lineOverrides) {
  return {
    id: 1,
    student: STUDENT,
    current_assessment_id: 10,
    reference_no: 'REF-1',
    claimed_amount: '9000.00',
    current_amount: '9000.00',
    is_changed_after_claim: false,
    status: 'open',
    disallow_reason: null,
    disallow_undo_reason: null,
    can_disallow: true,
    can_undo_disallowance: false,
    ...lineOverrides,
  }
}

describe('chips', () => {
  it('maps claim and line statuses and drops unknown ones', () => {
    expect(getClaimStatusChip('draft').label).toBe('Draft')
    expect(getClaimStatusChip('submitted').label).toBe('Submitted')
    expect(getClaimStatusChip('settled').label).toBe('Settled')
    expect(getClaimStatusChip('cancelled').label).toBe('Cancelled')
    expect(getClaimLineStatusChip('open').label).toBe('Open')
    expect(getClaimLineStatusChip('paid').label).toBe('Paid')
    expect(getClaimLineStatusChip('disallowed').label).toBe('Disallowed')
    expect(getClaimStatusChip('toString')).toBeNull()
    expect(getClaimLineStatusChip(null)).toBeNull()
  })
})

describe('buildClaimRows', () => {
  it('builds list rows with peso texts, names and the status chip', () => {
    const claimRows = [
      {
        id: 3,
        claim_number: 'GC-000003',
        school_year: { id: 2, name: '2026-2027' },
        program: { id: 4, name: 'ESC grantee' },
        claim_date: '2026-12-01',
        line_count: 2,
        claimed_total: '18000.00',
        open_total: '9000.00',
        status: 'submitted',
      },
    ]
    expect(buildClaimRows(claimRows)).toEqual([
      {
        key: 3,
        claimId: 3,
        number: 'GC-000003',
        schoolYearName: '2026-2027',
        programName: 'ESC grantee',
        dateText: 'Dec 1, 2026',
        lineCount: 2,
        claimedText: '₱18,000.00',
        openText: '₱9,000.00',
        chip: getClaimStatusChip('submitted'),
      },
    ])
    expect(buildClaimRows(null)).toEqual([])
  })
})

describe('buildChangedAfterClaimText', () => {
  it('reads the claimed and current amounts, or no current assessment, or nothing when unchanged', () => {
    const changedLine = buildLine({ is_changed_after_claim: true, current_amount: '4500.00' })
    expect(buildChangedAfterClaimText(changedLine)).toBe('Claimed ₱9,000.00 · now ₱4,500.00')
    const orphanLine = buildLine({ is_changed_after_claim: true, current_assessment_id: null, current_amount: '0.00' })
    expect(buildChangedAfterClaimText(orphanLine)).toBe('Claimed ₱9,000.00 · no current assessment')
    expect(buildChangedAfterClaimText(buildLine({}))).toBe('')
    expect(buildChangedAfterClaimText(null)).toBe('')
  })
})

describe('buildClaimLineRows', () => {
  it('builds line rows with action flags, reasons and an undo reason on an open line', () => {
    const claim = {
      lines: [
        buildLine({ id: 1 }),
        buildLine({
          id: 2,
          status: 'disallowed',
          disallow_reason: 'Not enrolled',
          can_disallow: false,
          can_undo_disallowance: true,
        }),
        buildLine({ id: 3, disallow_undo_reason: 'Paid by mistake', is_changed_after_claim: true, current_amount: '4500.00' }),
      ],
    }
    const lineRows = buildClaimLineRows(claim)
    expect(lineRows[0]).toMatchObject({
      studentName: 'Cruz, Ana L.',
      lrn: '1234',
      claimedText: '₱9,000.00',
      canDisallow: true,
      canUndo: false,
      reasonText: '',
    })
    expect(lineRows[1]).toMatchObject({ reasonText: 'Not enrolled', canDisallow: false, canUndo: true })
    expect(lineRows[1].statusChip.label).toBe('Disallowed')
    expect(lineRows[2]).toMatchObject({ reasonText: 'Undone: Paid by mistake', hasChanged: true })
    expect(buildClaimLineRows(null)).toEqual([])
  })
})

describe('totals and actions', () => {
  it('builds the four total tiles and reads each action flag strictly', () => {
    const totalItems = buildClaimTotalItems({
      claimed_total: '18000.00',
      collected_total: '9000.00',
      disallowed_total: '0.00',
      open_total: '9000.00',
    })
    expect(totalItems.map((totalItem) => totalItem.text)).toEqual(['₱18,000.00', '₱9,000.00', '₱0.00', '₱9,000.00'])
    expect(readClaimActions({ can_edit_lines: true, can_submit: 'yes', can_cancel: 1 })).toEqual({
      canEditLines: true,
      canSubmit: false,
      canCancel: false,
      canRecordCollection: false,
    })
  })
})

describe('buildCollectionRows', () => {
  it('builds valid and voided collection rows', () => {
    const claim = {
      collections: [
        {
          id: 5,
          collection_date: '2026-12-05',
          amount: '9000.00',
          reference_no: 'LDDAP-1',
          bank_account: { id: 1, code: '1020', name: 'Cash in bank' },
          lines: [{ claim_line_id: 1, amount: '9000.00' }],
          recorded_by: { id: 1, name: 'Maria' },
          voided_at: null,
          void_reason: null,
          can_void: true,
        },
        {
          id: 6,
          collection_date: '2026-12-06',
          amount: '4500.00',
          lines: [],
          voided_at: '2026-12-07',
          void_reason: 'Wrong',
          can_void: true,
        },
      ],
    }
    const collectionRows = buildCollectionRows(claim)
    expect(collectionRows[0]).toMatchObject({
      bankAccountText: '1020 · Cash in bank',
      lineCountText: '1 student',
      canVoid: true,
      recordedByText: 'Maria',
    })
    expect(collectionRows[0].statusChip.label).toBe('Valid')
    expect(collectionRows[1]).toMatchObject({ canVoid: false, voidReasonText: 'Wrong', lineCountText: '0 students' })
    expect(collectionRows[1].statusChip.label).toBe('Voided')
  })
})

describe('print', () => {
  it('skips disallowed lines and sums the rest', () => {
    const claim = {
      lines: [buildLine({ id: 1 }), buildLine({ id: 2, status: 'disallowed' }), buildLine({ id: 3, claimed_amount: '4500.50' })],
    }
    const printRows = buildClaimPrintRows(claim)
    expect(printRows.map((printRow) => printRow.number)).toEqual([1, 2])
    expect(printRows[1]).toMatchObject({ amountText: '₱4,500.50', studentName: 'Cruz, Ana L.' })
    expect(buildClaimPrintTotalText(claim)).toBe('₱13,500.50')
  })
})

describe('confirm texts and program options', () => {
  it('builds the submit and cancel texts', () => {
    const claim = { claim_number: 'GC-000001', line_count: 3, claimed_total: '27000.00' }
    expect(buildSubmitClaimConfirmText(claim)).toBe('Submit GC-000001? Its 3 students (₱27,000.00) will be frozen.')
    expect(buildCancelClaimConfirmText(claim)).toBe('Cancel draft GC-000001? Its students can be claimed again.')
  })

  it('lists active programs only, or all with an inactive suffix', () => {
    const programs = [
      { id: 1, name: 'ESC grantee', is_active: true },
      { id: 2, name: 'Old voucher', is_active: false },
    ]
    expect(listProgramOptions(programs, true)).toEqual([{ id: 1, name: 'ESC grantee' }])
    expect(listProgramOptions(programs, false)).toEqual([
      { id: 1, name: 'ESC grantee' },
      { id: 2, name: 'Old voucher (inactive)' },
    ])
    expect(listProgramOptions(null, true)).toEqual([])
  })
})
