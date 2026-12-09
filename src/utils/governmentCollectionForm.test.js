import { describe, it, expect } from 'vitest'
import {
  buildAllocationPreviewRows,
  buildCollectionPayload,
  buildLineIdErrorIndex,
  computeAllocation,
  createCollectionForm,
  findAllocationErrors,
  findCollectionHeaderErrors,
  listOpenLines,
  preselectOldestLines,
  toggleAllocatedLine,
} from '@/utils/governmentCollectionForm.js'

const TODAY = '2026-12-09'

function buildLine(lineId, status, amount) {
  return {
    id: lineId,
    status,
    claimed_amount: amount,
    student: { id: lineId, first_name: 'Ana', middle_name: null, last_name: `Cruz${lineId}` },
  }
}

const CLAIM = {
  lines: [buildLine(3, 'open', '4500.00'), buildLine(1, 'open', '9000.00'), buildLine(4, 'paid', '9000.00'), buildLine(2, 'open', '9000.00'), buildLine(5, 'disallowed', '100.00')],
}
const OPEN_LINES = listOpenLines(CLAIM)

function buildForm(formOverrides) {
  return { ...createCollectionForm(TODAY, 1), amount: '9000.00', referenceNo: 'LDDAP-1', selectedLineIds: [1], ...formOverrides }
}

describe('createCollectionForm', () => {
  it('starts with today, a string bank account and nothing selected', () => {
    expect(createCollectionForm(TODAY, 7)).toEqual({
      collectionDate: TODAY,
      amount: '',
      referenceNo: '',
      bankAccountId: '7',
      remarks: '',
      selectedLineIds: [],
    })
    expect(createCollectionForm(TODAY, null).bankAccountId).toBe('')
  })
})

describe('listOpenLines', () => {
  it('keeps open lines only, sorted by id ascending, with cents', () => {
    expect(OPEN_LINES.map((openLine) => openLine.lineId)).toEqual([1, 2, 3])
    expect(OPEN_LINES[0]).toEqual({ lineId: 1, studentName: 'Cruz1, Ana', claimedCents: 900000 })
    expect(listOpenLines(null)).toEqual([])
  })
})

describe('preselectOldestLines', () => {
  it('walks the lines in id order (C6) and returns nothing for an invalid or zero amount', () => {
    expect(preselectOldestLines(OPEN_LINES, '13500.00')).toEqual([1, 3])
    expect(preselectOldestLines(OPEN_LINES, '9000')).toEqual([1])
    expect(preselectOldestLines(OPEN_LINES, '22500.00')).toEqual([1, 2, 3])
    expect(preselectOldestLines(OPEN_LINES, '')).toEqual([])
    expect(preselectOldestLines(OPEN_LINES, '1e3')).toEqual([])
    expect(preselectOldestLines(OPEN_LINES, '0')).toEqual([])
  })
})

describe('selection and allocation', () => {
  it('toggles a line and computes the figures and preview rows', () => {
    expect(toggleAllocatedLine([1, 2], 2)).toEqual([1])
    expect(toggleAllocatedLine([1], 3)).toEqual([1, 3])
    expect(computeAllocation(OPEN_LINES, buildForm({ amount: '13500.00', selectedLineIds: [1] }))).toEqual({
      amountCents: 1350000,
      selectedCents: 900000,
      openCents: 2250000,
      differenceCents: 450000,
    })
    expect(computeAllocation(OPEN_LINES, buildForm({ amount: 'abc' })).differenceCents).toBeNull()
    expect(buildAllocationPreviewRows(OPEN_LINES, [2])[1]).toMatchObject({ lineId: 2, amountText: '₱9,000.00', isSelected: true })
  })
})

describe('findAllocationErrors', () => {
  it('accepts an amount equal to the selected lines, trimmed (C5)', () => {
    expect(findAllocationErrors(buildForm({}), OPEN_LINES)).toEqual({})
    expect(findAllocationErrors(buildForm({ amount: ' 9000 ' }), OPEN_LINES)).toEqual({})
  })

  it('caps the amount at the open amount inclusive and refuses invalid amounts (C5)', () => {
    const fullForm = buildForm({ amount: '22500.00', selectedLineIds: [1, 2, 3] })
    expect(findAllocationErrors(fullForm, OPEN_LINES)).toEqual({})
    expect(findAllocationErrors({ ...fullForm, amount: '22500.01' }, OPEN_LINES).amount).toEqual([
      "The amount exceeds the claim's open amount of ₱22,500.00.",
    ])
    for (const badAmount of ['0', '1e3', '9000.005', '']) {
      expect(findAllocationErrors(buildForm({ amount: badAmount }), OPEN_LINES).amount).toEqual([
        'Enter an amount greater than zero with up to 2 decimals.',
      ])
    }
  })

  it('flags an amount that differs from the selected lines (C7) and an empty selection', () => {
    expect(findAllocationErrors(buildForm({ amount: '13500.00' }), OPEN_LINES).amount).toEqual([
      "The amount must equal the selected lines' total of ₱9,000.00.",
    ])
    expect(findAllocationErrors(buildForm({ selectedLineIds: [] }), OPEN_LINES).line_ids).toEqual(['Pick at least one open line.'])
  })
})

describe('findCollectionHeaderErrors', () => {
  it('requires a reference, bounds the lengths and accepts today but not tomorrow (C13)', () => {
    expect(findCollectionHeaderErrors(buildForm({}), TODAY)).toEqual({})
    expect(findCollectionHeaderErrors(buildForm({ referenceNo: ' ' }), TODAY).reference_no).toEqual([
      'Enter the check, LDDAP or bank reference.',
    ])
    expect(findCollectionHeaderErrors(buildForm({ referenceNo: 'a'.repeat(51) }), TODAY).reference_no).toBeDefined()
    expect(findCollectionHeaderErrors(buildForm({ remarks: 'a'.repeat(501) }), TODAY).remarks).toBeDefined()
    expect(findCollectionHeaderErrors(buildForm({ collectionDate: '2026-12-10' }), TODAY).collection_date).toEqual([
      'The collection date cannot be in the future.',
    ])
  })
})

describe('buildCollectionPayload', () => {
  it('sends a 2-decimal amount, line ids in open-line order and omits a blank bank account', () => {
    const collectionForm = buildForm({ amount: '13500', selectedLineIds: [3, 1], bankAccountId: '', remarks: ' ' })
    expect(buildCollectionPayload(collectionForm, OPEN_LINES)).toEqual({
      collection_date: TODAY,
      amount: '13500.00',
      reference_no: 'LDDAP-1',
      remarks: null,
      line_ids: [1, 3],
    })
    expect(buildCollectionPayload(buildForm({ bankAccountId: '5' }), OPEN_LINES).bank_account_id).toBe(5)
    expect(buildLineIdErrorIndex(collectionForm, OPEN_LINES)).toEqual({ 1: 0, 3: 1 })
  })
})
