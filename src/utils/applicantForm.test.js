import { describe, it, expect } from 'vitest'
import {
  APPLICANT_FIELD_KEYS,
  buildApplicantPayload,
  buildFormFromApplicant,
  createApplicantForm,
  findApplicantErrors,
} from '@/utils/applicantForm.js'

const TODAY = '2026-12-24'

function buildValidForm(patch = {}) {
  return { ...createApplicantForm(), last_name: 'Cruz', first_name: 'Ana', ...patch }
}

function buildFile(fileName, fileSize) {
  return { name: fileName, size: fileSize }
}

describe('applicantForm', () => {
  it('requires both names', () => {
    const applicantErrors = findApplicantErrors(createApplicantForm(), TODAY)
    expect(Object.keys(applicantErrors).sort()).toEqual(['first_name', 'last_name'])
  })

  it('accepts a blank email and refuses a malformed one', () => {
    expect(findApplicantErrors(buildValidForm({ email: '' }), TODAY)).toEqual({})
    expect(findApplicantErrors(buildValidForm({ email: 'ana@' }), TODAY).email).toEqual(['Enter a valid email address.'])
    expect(findApplicantErrors(buildValidForm({ email: 'ana@example.com' }), TODAY)).toEqual({})
  })

  it('refuses an unknown source and keeps a blank one', () => {
    expect(findApplicantErrors(buildValidForm({ source: 'radio' }), TODAY).source).toEqual(['Choose a value.'])
    expect(findApplicantErrors(buildValidForm({ source: 'walk_in' }), TODAY)).toEqual({})
    expect(findApplicantErrors(buildValidForm({ source: '' }), TODAY)).toEqual({})
  })

  it('refuses a birth date of today and accepts yesterday', () => {
    expect(findApplicantErrors(buildValidForm({ birth_date: TODAY }), TODAY).birth_date).toEqual([
      'The birth date must be before today.',
    ])
    expect(findApplicantErrors(buildValidForm({ birth_date: '2026-12-23' }), TODAY)).toEqual({})
  })

  it('refuses a 6 MB resume and a .docx resume', () => {
    expect(findApplicantErrors(buildValidForm({ resume: buildFile('cv.pdf', 6 * 1024 * 1024) }), TODAY).resume).toEqual([
      'The file must be 5 MB or smaller.',
    ])
    expect(findApplicantErrors(buildValidForm({ resume: buildFile('cv.docx', 100) }), TODAY).resume).toEqual([
      'Attach a PDF, JPG or PNG file.',
    ])
  })

  it('accepts no resume at all', () => {
    expect(findApplicantErrors(buildValidForm({ resume: null }), TODAY)).toEqual({})
    expect(findApplicantErrors(buildValidForm({ resume: buildFile('cv.pdf', 1024) }), TODAY)).toEqual({})
  })

  it('builds a payload with the nine keys, blanks as null and the resume kept', () => {
    const resumeFile = buildFile('cv.pdf', 10)
    const applicantPayload = buildApplicantPayload(buildValidForm({ middle_name: ' ', source: 'referral', resume: resumeFile }))
    expect(Object.keys(applicantPayload).sort()).toEqual([...APPLICANT_FIELD_KEYS].sort())
    expect(applicantPayload).toMatchObject({ last_name: 'Cruz', middle_name: null, email: null, source: 'referral' })
    expect(applicantPayload.resume).toBe(resumeFile)
    expect(buildFormFromApplicant({ last_name: 'Cruz', email: null }).email).toBe('')
  })
})
