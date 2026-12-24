import { describe, it, expect } from 'vitest'
import {
  CHANGE_REQUEST_FIELDS,
  REASON_TOO_LONG_MESSAGE,
  UNCHANGED_MESSAGE,
  buildChangeRequestPayload,
  createChangeRequestForm,
  findChangeRequestFormErrors,
  mapChangeRequestErrors,
} from '@/utils/changeRequestForm.js'
import { EMAIL_MESSAGE } from '@/utils/hrEmployeeForm.js'

const PROFILE = {
  address: 'Old street',
  contact: null,
  personal_email: 'a@b.co',
  emergency_contact_name: null,
  emergency_contact_relationship: null,
  emergency_contact_number: null,
}

function buildForm(overrides) {
  return { ...createChangeRequestForm(PROFILE), ...overrides }
}

describe('changeRequestForm', () => {
  it('prefills six fields from the profile with nulls as empty text', () => {
    expect(CHANGE_REQUEST_FIELDS).toHaveLength(6)
    expect(createChangeRequestForm(PROFILE)).toEqual({
      address: 'Old street',
      contact: '',
      personal_email: 'a@b.co',
      emergency_contact_name: '',
      emergency_contact_relationship: '',
      emergency_contact_number: '',
      reason: '',
    })
  })

  it('checks every length edge on both sides', () => {
    const limits = { address: 500, contact: 20, personal_email: 150, emergency_contact_name: 150, emergency_contact_relationship: 50, emergency_contact_number: 20 }
    for (const [fieldKey, maxLength] of Object.entries(limits)) {
      const fieldValue = fieldKey === 'personal_email' ? `${'a'.repeat(maxLength - 5)}@b.co` : 'x'.repeat(maxLength)
      expect(findChangeRequestFormErrors(buildForm({ [fieldKey]: fieldValue }), PROFILE)[fieldKey]).toBeUndefined()
      const tooLong = fieldKey === 'personal_email' ? `${'a'.repeat(maxLength - 4)}@b.co` : 'x'.repeat(maxLength + 1)
      expect(findChangeRequestFormErrors(buildForm({ [fieldKey]: tooLong }), PROFILE)[fieldKey]).toHaveLength(1)
    }
  })

  it('checks the email format and the reason edges', () => {
    expect(findChangeRequestFormErrors(buildForm({ personal_email: 'nope' }), PROFILE).personal_email).toEqual([EMAIL_MESSAGE])
    expect(findChangeRequestFormErrors(buildForm({ contact: '0917', reason: 'r'.repeat(500) }), PROFILE)).toEqual({})
    expect(findChangeRequestFormErrors(buildForm({ contact: '0917', reason: 'r'.repeat(501) }), PROFILE).reason).toEqual([
      REASON_TOO_LONG_MESSAGE,
    ])
  })

  it('treats empty and null as equal and trims before comparing', () => {
    expect(findChangeRequestFormErrors(buildForm({ contact: '   ', address: ' Old street ' }), PROFILE)).toEqual({
      requested_values: [UNCHANGED_MESSAGE],
    })
  })

  it('sends only the changed keys, blank as null, and a blank reason as null', () => {
    const changePayload = buildChangeRequestPayload(buildForm({ contact: ' 0917 ', address: '', reason: '  ' }), PROFILE)
    expect(changePayload).toEqual({ requested_values: { address: null, contact: '0917' }, reason: null })
    expect(buildChangeRequestPayload(buildForm({ contact: '0917', reason: ' Moved ' }), PROFILE).reason).toBe('Moved')
  })

  it('moves nested be keys onto the fields', () => {
    expect(
      mapChangeRequestErrors({ 'requested_values.contact': ['Too long.'], requested_values: ['Pending.'], reason: ['x'] }),
    ).toEqual({ contact: ['Too long.'], requested_values: ['Pending.'], reason: ['x'] })
    expect(mapChangeRequestErrors(null)).toEqual({})
  })
})
