import { describe, it, expect } from 'vitest'
import {
  buildRequirementItemPayload,
  createRequirementItemForm,
  findRequirementFileError,
  findRequirementItemErrors,
  readRequirementFieldErrors,
} from '@/utils/studentRequirementForm.js'

const TODAY = '2026-12-10'
const WAIVE_MESSAGE = 'A remark is required to waive a requirement.'

function buildForm(overrides) {
  return { status: 'pending', date_submitted: TODAY, remarks: '', is_original: false, ...overrides }
}

describe('createRequirementItemForm', () => {
  it('copies a submitted item', () => {
    const requirementItem = { status: 'submitted', date_submitted: '2026-12-01', remarks: 'Photocopy', is_original: true }
    expect(createRequirementItemForm(requirementItem, TODAY)).toEqual({
      status: 'submitted',
      date_submitted: '2026-12-01',
      remarks: 'Photocopy',
      is_original: true,
    })
  })

  it('prefills today for a pending item without a date', () => {
    const requirementItem = { status: 'pending', date_submitted: null, remarks: null, is_original: false }
    expect(createRequirementItemForm(requirementItem, TODAY).date_submitted).toBe(TODAY)
  })
})

describe('findRequirementItemErrors', () => {
  it('requires a remark to waive, including a whitespace remark', () => {
    expect(findRequirementItemErrors(buildForm({ status: 'waived' }), TODAY).remarks).toEqual([WAIVE_MESSAGE])
    expect(findRequirementItemErrors(buildForm({ status: 'waived', remarks: '   ' }), TODAY).remarks).toEqual([WAIVE_MESSAGE])
    expect(findRequirementItemErrors(buildForm({ status: 'waived', remarks: 'Lost in a fire' }), TODAY)).toEqual({})
  })

  it('requires a date when submitted', () => {
    const formErrors = findRequirementItemErrors(buildForm({ status: 'submitted', date_submitted: '' }), TODAY)
    expect(formErrors.date_submitted).toEqual(['The date submitted is required when the requirement is submitted.'])
  })

  it('accepts today and refuses tomorrow', () => {
    expect(findRequirementItemErrors(buildForm({ status: 'submitted', date_submitted: TODAY }), TODAY)).toEqual({})
    const futureErrors = findRequirementItemErrors(buildForm({ status: 'submitted', date_submitted: '2026-12-11' }), TODAY)
    expect(futureErrors.date_submitted).toEqual(['The date submitted cannot be in the future.'])
  })

  it('checks remarks at 1000 and 1001 characters', () => {
    expect(findRequirementItemErrors(buildForm({ remarks: 'r'.repeat(1000) }), TODAY)).toEqual({})
    expect(Object.keys(findRequirementItemErrors(buildForm({ remarks: 'r'.repeat(1001) }), TODAY))).toEqual(['remarks'])
  })

  it('refuses an unknown status', () => {
    expect(findRequirementItemErrors(buildForm({ status: 'lost' }), TODAY).status).toEqual(['Choose a status.'])
  })
})

describe('buildRequirementItemPayload', () => {
  it('keeps the date when submitted', () => {
    const payload = buildRequirementItemPayload(buildForm({ status: 'submitted', date_submitted: '2026-12-01', is_original: true }))
    expect(payload).toEqual({ status: 'submitted', date_submitted: '2026-12-01', remarks: null, is_original: true })
  })

  it('nulls the date for pending and waived and a blank remark', () => {
    expect(buildRequirementItemPayload(buildForm({ status: 'pending', remarks: '  ' }))).toEqual({
      status: 'pending',
      date_submitted: null,
      remarks: null,
      is_original: false,
    })
    expect(buildRequirementItemPayload(buildForm({ status: 'waived', remarks: ' Lost ' })).date_submitted).toBeNull()
  })
})

describe('findRequirementFileError', () => {
  it('accepts PDF, JPG, JPEG and PNG in any case', () => {
    for (const fileName of ['a.pdf', 'B.PDF', 'c.jpg', 'd.JPEG', 'e.Png']) {
      expect(findRequirementFileError({ name: fileName, size: 100 })).toBe('')
    }
  })

  it('refuses other types, even a renamed one without an extension', () => {
    expect(findRequirementFileError({ name: 'a.docx', size: 100 })).toBe('Attach a PDF, JPG or PNG file.')
    expect(findRequirementFileError({ name: 'a.exe', size: 100 })).toBe('Attach a PDF, JPG or PNG file.')
    expect(findRequirementFileError({ name: 'pdf', size: 100 })).toBe('Attach a PDF, JPG or PNG file.')
  })

  it('accepts exactly 5 MB and refuses one byte more', () => {
    expect(findRequirementFileError({ name: 'a.pdf', size: 5242880 })).toBe('')
    expect(findRequirementFileError({ name: 'a.pdf', size: 5242881 })).toBe('The file must be 5 MB or smaller.')
  })

  it('refuses a missing file', () => {
    expect(findRequirementFileError(null)).toBe('Choose a file to upload.')
  })
})

describe('readRequirementFieldErrors', () => {
  it('routes a 422 errors.file (storage failure) to the file field and ignores message-only failures', () => {
    const storageError = {
      response: {
        status: 422,
        data: { message: 'x', errors: { file: ['The file could not be saved. Try again.'] } },
      },
    }
    expect(readRequirementFieldErrors(storageError)).toEqual({ file: ['The file could not be saved. Try again.'] })
    expect(readRequirementFieldErrors({ response: { status: 422, data: { message: 'Not applicable.' } } })).toBeNull()
    expect(readRequirementFieldErrors({ response: { status: 404, data: { errors: { file: ['x'] } } } })).toBeNull()
    expect(readRequirementFieldErrors(new Error('network'))).toBeNull()
  })
})
