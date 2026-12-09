import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  cancelGovernmentClaim,
  createGovernmentClaim,
  disallowClaimLine,
  fetchEligibleStudents,
  fetchGovernmentClaim,
  fetchGovernmentClaims,
  fetchGovernmentPrograms,
  recordGovernmentCollection,
  submitGovernmentClaim,
  undoClaimLineDisallowance,
  updateGovernmentClaimLines,
  voidGovernmentCollection,
} from '@/services/governmentClaimService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const RESPONSE_BODY = { government_claim: { id: 7 } }

beforeEach(() => {
  vi.clearAllMocks()
  http.get.mockResolvedValue({ data: RESPONSE_BODY })
  http.post.mockResolvedValue({ data: RESPONSE_BODY })
  http.put.mockResolvedValue({ data: RESPONSE_BODY })
})

describe('governmentClaimService', () => {
  it('fetchGovernmentPrograms gets the programs', async () => {
    await expect(fetchGovernmentPrograms()).resolves.toEqual(RESPONSE_BODY)
    expect(http.get).toHaveBeenCalledWith('/government-claims/programs')
  })

  it('fetchGovernmentClaims sends the filter params', async () => {
    const claimListParams = { school_year_id: 2, discount_type_id: 3, status: 'draft', page: 1 }
    await expect(fetchGovernmentClaims(claimListParams)).resolves.toEqual(RESPONSE_BODY)
    expect(http.get).toHaveBeenCalledWith('/government-claims', { params: claimListParams })
  })

  it('fetchEligibleStudents sends the year and program', async () => {
    const eligibleParams = { school_year_id: 2, discount_type_id: 3 }
    await expect(fetchEligibleStudents(eligibleParams)).resolves.toEqual(RESPONSE_BODY)
    expect(http.get).toHaveBeenCalledWith('/government-claims/eligible-students', { params: eligibleParams })
  })

  it('fetchGovernmentClaim gets one claim', async () => {
    await expect(fetchGovernmentClaim(7)).resolves.toEqual(RESPONSE_BODY)
    expect(http.get).toHaveBeenCalledWith('/government-claims/7')
  })

  it('createGovernmentClaim posts the payload', async () => {
    const claimPayload = { school_year_id: 2, discount_type_id: 3, student_ids: [1] }
    await expect(createGovernmentClaim(claimPayload)).resolves.toEqual(RESPONSE_BODY)
    expect(http.post).toHaveBeenCalledWith('/government-claims', claimPayload)
  })

  it('updateGovernmentClaimLines puts the full student list', async () => {
    await expect(updateGovernmentClaimLines(7, { student_ids: [1, 2] })).resolves.toEqual(RESPONSE_BODY)
    expect(http.put).toHaveBeenCalledWith('/government-claims/7/lines', { student_ids: [1, 2] })
  })

  it('submitGovernmentClaim puts with no body', async () => {
    await expect(submitGovernmentClaim(7)).resolves.toEqual(RESPONSE_BODY)
    expect(http.put).toHaveBeenCalledWith('/government-claims/7/submit')
  })

  it('cancelGovernmentClaim puts with no body', async () => {
    await expect(cancelGovernmentClaim(7)).resolves.toEqual(RESPONSE_BODY)
    expect(http.put).toHaveBeenCalledWith('/government-claims/7/cancel')
  })

  it('recordGovernmentCollection posts under the claim', async () => {
    const collectionPayload = { amount: '9000.00', line_ids: [1] }
    await expect(recordGovernmentCollection(7, collectionPayload)).resolves.toEqual(RESPONSE_BODY)
    expect(http.post).toHaveBeenCalledWith('/government-claims/7/collections', collectionPayload)
  })

  it('voidGovernmentCollection puts the void reason', async () => {
    await expect(voidGovernmentCollection(5, { void_reason: 'Wrong LDDAP' })).resolves.toEqual(RESPONSE_BODY)
    expect(http.put).toHaveBeenCalledWith('/government-collections/5/void', { void_reason: 'Wrong LDDAP' })
  })

  it('disallowClaimLine puts the reason', async () => {
    await expect(disallowClaimLine(4, { reason: 'Not enrolled' })).resolves.toEqual(RESPONSE_BODY)
    expect(http.put).toHaveBeenCalledWith('/government-claim-lines/4/disallow', { reason: 'Not enrolled' })
  })

  it('undoClaimLineDisallowance puts the reason', async () => {
    await expect(undoClaimLineDisallowance(4, { reason: 'Paid by mistake' })).resolves.toEqual(RESPONSE_BODY)
    expect(http.put).toHaveBeenCalledWith('/government-claim-lines/4/undo-disallowance', { reason: 'Paid by mistake' })
  })

  it('rejects an invalid id before any request', async () => {
    await expect(fetchGovernmentClaim('5')).rejects.toThrow('A valid government claim id is required.')
    await expect(voidGovernmentCollection(0, {})).rejects.toThrow('A valid government collection id is required.')
    await expect(disallowClaimLine(-1, {})).rejects.toThrow('A valid claim line id is required.')
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
  })
})
