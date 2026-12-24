import { describe, it, expect } from 'vitest'
import {
  BRANCH_CODE_MESSAGE,
  EMPLOYER_PROFILE_FIELDS,
  PAGIBIG_EMPLOYER_ID_MESSAGE,
  PHILHEALTH_PEN_MESSAGE,
  RDO_CODE_MESSAGE,
  SSS_EMPLOYER_NO_MESSAGE,
  TIN_MESSAGE,
  ZIP_CODE_MESSAGE,
  buildEmployerProfilePayload,
  createEmployerProfileForm,
  findEmployerProfileErrors,
} from '@/utils/employerProfileForm.js'

function buildValidForm(overrides = {}) {
  return {
    registered_name: 'SRPHS Inc.',
    address: '1 Lagoon St.',
    zip_code: '1000',
    tin: '123-456-789',
    branch_code: '000',
    rdo_code: '21A',
    sss_employer_no: '12-3456789-0',
    philhealth_pen: '12-345678901-2',
    pagibig_employer_id: '1234-5678-9012',
    signatory_name: 'Ana Cruz',
    signatory_title: 'Principal',
    ...overrides,
  }
}

describe('employerProfileForm', () => {
  it('creates the form from null and from a record', () => {
    expect(Object.keys(createEmployerProfileForm(null))).toEqual(EMPLOYER_PROFILE_FIELDS.map((field) => field.key))
    expect(Object.values(createEmployerProfileForm(null)).every((fieldText) => fieldText === '')).toBe(true)
    expect(createEmployerProfileForm({ tin: '123456789', zip_code: null, is_complete: true })).toMatchObject({ tin: '123456789', zip_code: '' })
  })

  it('requires every field except the zip code', () => {
    const blankErrors = findEmployerProfileErrors(createEmployerProfileForm(null))
    expect(Object.keys(blankErrors)).toHaveLength(10)
    expect(blankErrors.zip_code).toBeUndefined()
    expect(blankErrors.registered_name).toEqual(['Enter the registered name.'])
    expect(blankErrors.sss_employer_no).toEqual(['Enter the sss employer no.'])
    expect(findEmployerProfileErrors(buildValidForm({ zip_code: '' }))).toEqual({})
  })

  it('uses the verbatim be messages for number fields and strips dashes first', () => {
    expect(findEmployerProfileErrors(buildValidForm())).toEqual({})
    const badErrors = findEmployerProfileErrors(
      buildValidForm({ tin: '123-456-78', zip_code: '10', sss_employer_no: '123', philhealth_pen: '1234', pagibig_employer_id: '12' }),
    )
    expect(badErrors).toEqual({
      tin: [TIN_MESSAGE],
      zip_code: [ZIP_CODE_MESSAGE],
      sss_employer_no: [SSS_EMPLOYER_NO_MESSAGE],
      philhealth_pen: [PHILHEALTH_PEN_MESSAGE],
      pagibig_employer_id: [PAGIBIG_EMPLOYER_ID_MESSAGE],
    })
  })

  it('accepts branch codes of 3 or 5 digits and RDO codes with an optional letter', () => {
    for (const branchCode of ['000', '00000']) expect(findEmployerProfileErrors(buildValidForm({ branch_code: branchCode }))).toEqual({})
    expect(findEmployerProfileErrors(buildValidForm({ branch_code: '0000' })).branch_code).toEqual([BRANCH_CODE_MESSAGE])
    for (const rdoCode of ['21', '21A', '021']) expect(findEmployerProfileErrors(buildValidForm({ rdo_code: rdoCode }))).toEqual({})
    expect(findEmployerProfileErrors(buildValidForm({ rdo_code: 'ABC' })).rdo_code).toEqual([RDO_CODE_MESSAGE])
  })

  it('limits the text fields to 150, 255, 150 and 100 characters', () => {
    expect(findEmployerProfileErrors(buildValidForm({ registered_name: 'a'.repeat(150) }))).toEqual({})
    expect(findEmployerProfileErrors(buildValidForm({ registered_name: 'a'.repeat(151) })).registered_name).toEqual([
      'Registered name must be at most 150 characters.',
    ])
    expect(findEmployerProfileErrors(buildValidForm({ signatory_title: 'a'.repeat(101) })).signatory_title).toEqual([
      'Signatory title must be at most 100 characters.',
    ])
  })

  it('builds the payload with trimmed text, stripped numbers and a null blank zip', () => {
    expect(buildEmployerProfilePayload(buildValidForm({ registered_name: '  SRPHS Inc. ', zip_code: ' ' }))).toEqual({
      registered_name: 'SRPHS Inc.',
      address: '1 Lagoon St.',
      zip_code: null,
      tin: '123456789',
      branch_code: '000',
      rdo_code: '21A',
      sss_employer_no: '1234567890',
      philhealth_pen: '123456789012',
      pagibig_employer_id: '123456789012',
      signatory_name: 'Ana Cruz',
      signatory_title: 'Principal',
    })
  })
})
