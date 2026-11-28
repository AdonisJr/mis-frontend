import { describe, it, expect } from 'vitest'
import {
  ALREADY_LINKED_MESSAGE,
  EMAIL_FORMAT_MESSAGE,
  MOBILE_NUMBER_FORMAT_MESSAGE,
  MOBILE_NUMBER_REQUIRED_MESSAGE,
  NAME_LENGTH_MESSAGE,
  NAME_REQUIRED_MESSAGE,
  PARENT_LINK_MODE_EXISTING,
  PARENT_LINK_MODE_NEW,
  PARENT_RELATIONSHIPS,
  PARENT_RELATIONSHIP_OPTIONS,
  RELATIONSHIP_INVALID_MESSAGE,
  RELATIONSHIP_REQUIRED_MESSAGE,
  buildCreateParentPayload,
  buildParentFormFromGuardian,
  createEmptyParentLinkForm,
  findMobileNumberError,
  findParentLinkFormErrors,
  isParentAlreadyLinked,
  isValidMobileNumber,
  normalizeMobileNumber,
  pickParentByMobileNumber,
} from '@/utils/parentForm.js'

const MOBILE = '09171234567'

describe('relationships', () => {
  it('are frozen with 4 values and matching options', () => {
    expect(Object.isFrozen(PARENT_RELATIONSHIPS)).toBe(true)
    expect(PARENT_RELATIONSHIPS).toEqual(['Mother', 'Father', 'Guardian', 'Other'])
    expect(PARENT_RELATIONSHIP_OPTIONS.map((option) => option.value)).toEqual(PARENT_RELATIONSHIPS)
    expect(PARENT_RELATIONSHIP_OPTIONS.every((option) => option.value === option.label)).toBe(true)
  })
})

describe('normalizeMobileNumber', () => {
  it('strips spaces, dashes, dots and brackets', () => {
    expect(normalizeMobileNumber('0917 123 4567')).toBe(MOBILE)
    expect(normalizeMobileNumber('0917-123-4567')).toBe(MOBILE)
    expect(normalizeMobileNumber('(0917) 123.4567')).toBe(MOBILE)
  })

  it('turns the international form into the local form', () => {
    expect(normalizeMobileNumber('+63 917 123 4567')).toBe(MOBILE)
    expect(normalizeMobileNumber('639171234567')).toBe(MOBILE)
  })

  it('returns an empty text for a non-string and keeps other text', () => {
    expect(normalizeMobileNumber(null)).toBe('')
    expect(normalizeMobileNumber(12345)).toBe('')
    expect(normalizeMobileNumber('12345')).toBe('12345')
  })
})

describe('isValidMobileNumber', () => {
  it('accepts exactly 11 digits starting with 09', () => {
    expect(isValidMobileNumber(MOBILE)).toBe(true)
    expect(isValidMobileNumber('0917123456')).toBe(false)
    expect(isValidMobileNumber('091712345678')).toBe(false)
    expect(isValidMobileNumber('08171234567')).toBe(false)
    expect(isValidMobileNumber(9171234567)).toBe(false)
  })
})

describe('findMobileNumberError', () => {
  it('reports required, format, or nothing', () => {
    expect(findMobileNumberError('  ')).toBe(MOBILE_NUMBER_REQUIRED_MESSAGE)
    expect(findMobileNumberError('0917')).toBe(MOBILE_NUMBER_FORMAT_MESSAGE)
    expect(findMobileNumberError('+63 917 123 4567')).toBe('')
  })
})

describe('createEmptyParentLinkForm', () => {
  it('has four blank fields', () => {
    expect(createEmptyParentLinkForm()).toEqual({ name: '', mobile_number: '', email: '', relationship: '' })
  })
})

describe('buildParentFormFromGuardian', () => {
  it('prefills name, mobile number and relationship', () => {
    const student = {
      guardian_name: 'Maria Dela Cruz',
      guardian_relationship: 'mother',
      guardian_contact: '0918 765 4321',
    }
    expect(buildParentFormFromGuardian(student)).toEqual({
      name: 'Maria Dela Cruz',
      mobile_number: '09187654321',
      email: '',
      relationship: 'Mother',
    })
  })

  it('falls back to blanks for unusable guardian values', () => {
    const student = { guardian_name: null, guardian_relationship: 'Tita', guardian_contact: '8123-4567' }
    expect(buildParentFormFromGuardian(student)).toEqual(createEmptyParentLinkForm())
    expect(buildParentFormFromGuardian(null)).toEqual(createEmptyParentLinkForm())
  })
})

describe('findParentLinkFormErrors', () => {
  it('checks only mobile number and relationship in existing mode', () => {
    const fieldErrors = findParentLinkFormErrors(createEmptyParentLinkForm(), PARENT_LINK_MODE_EXISTING)
    expect(fieldErrors).toEqual({
      mobile_number: [MOBILE_NUMBER_REQUIRED_MESSAGE],
      relationship: [RELATIONSHIP_REQUIRED_MESSAGE],
    })
  })

  it('rejects a relationship outside the list', () => {
    const formValues = { mobile_number: MOBILE, relationship: 'Uncle' }
    expect(findParentLinkFormErrors(formValues, PARENT_LINK_MODE_EXISTING)).toEqual({
      relationship: [RELATIONSHIP_INVALID_MESSAGE],
    })
  })

  it('checks the name length in new mode', () => {
    const baseForm = { mobile_number: MOBILE, relationship: 'Mother', email: '' }
    const blankErrors = findParentLinkFormErrors({ ...baseForm, name: '  ' }, PARENT_LINK_MODE_NEW)
    const longErrors = findParentLinkFormErrors({ ...baseForm, name: 'a'.repeat(256) }, PARENT_LINK_MODE_NEW)
    const okErrors = findParentLinkFormErrors({ ...baseForm, name: 'a'.repeat(255) }, PARENT_LINK_MODE_NEW)
    expect(blankErrors.name).toEqual([NAME_REQUIRED_MESSAGE])
    expect(longErrors.name).toEqual([NAME_LENGTH_MESSAGE])
    expect(okErrors).not.toHaveProperty('name')
  })

  it('checks the email format only when it is filled', () => {
    const baseForm = { name: 'Maria', mobile_number: MOBILE, relationship: 'Mother' }
    const badErrors = findParentLinkFormErrors({ ...baseForm, email: 'not-an-email' }, PARENT_LINK_MODE_NEW)
    const blankErrors = findParentLinkFormErrors({ ...baseForm, email: '' }, PARENT_LINK_MODE_NEW)
    expect(badErrors.email).toEqual([EMAIL_FORMAT_MESSAGE])
    expect(blankErrors).not.toHaveProperty('email')
  })

  it('returns no errors for a valid new parent form', () => {
    const formValues = { name: 'Maria', mobile_number: '+63 917 123 4567', email: 'maria@example.com', relationship: 'Mother' }
    expect(findParentLinkFormErrors(formValues, PARENT_LINK_MODE_NEW)).toEqual({})
  })
})

describe('buildCreateParentPayload', () => {
  it('trims, normalises and sends a null email when blank', () => {
    const formValues = { name: '  Maria Dela Cruz ', mobile_number: '0917 123 4567', email: ' ', relationship: 'Mother' }
    expect(buildCreateParentPayload(formValues, 7)).toEqual({
      name: 'Maria Dela Cruz',
      mobile_number: MOBILE,
      email: null,
      student_id: 7,
      relationship: 'Mother',
    })
    expect(buildCreateParentPayload({ ...formValues, email: ' m@example.com ' }, 7).email).toBe('m@example.com')
  })
})

describe('pickParentByMobileNumber', () => {
  it('picks the exact match among partial matches', () => {
    const parents = [
      { id: 1, mobile_number: '09171234560' },
      { id: 2, mobile_number: MOBILE },
    ]
    expect(pickParentByMobileNumber(parents, MOBILE)).toEqual(parents[1])
    expect(pickParentByMobileNumber(parents, '09990000000')).toBeNull()
    expect(pickParentByMobileNumber(undefined, MOBILE)).toBeNull()
  })
})

describe('isParentAlreadyLinked', () => {
  it('checks the linked parent ids', () => {
    expect(isParentAlreadyLinked([{ id: 5 }], 5)).toBe(true)
    expect(isParentAlreadyLinked([{ id: 5 }], 6)).toBe(false)
    expect(isParentAlreadyLinked(undefined, 5)).toBe(false)
    expect(ALREADY_LINKED_MESSAGE).toBe('This parent is already linked to this student.')
  })
})
