import { describe, it, expect } from 'vitest'
import {
  APPLICANT_SOURCE_OPTIONS,
  PURGED_CHIP,
  buildApplicantDeleteMessage,
  buildApplicantInfoItems,
  buildApplicantRows,
  buildDuplicateWarningItems,
  formatApplicantName,
  formatResumeText,
  isPurgedApplicant,
} from '@/utils/applicantDisplay.js'

const APPLICANT = {
  id: 5,
  last_name: 'Cruz',
  first_name: 'Ana',
  middle_name: 'Lim',
  email: 'ana@example.com',
  contact: '0917',
  address: null,
  source: 'referral',
  birth_date: '1999-05-04',
  file_name: 'cv.pdf',
  file_size: 2048,
  purged_at: null,
  created_at: '2026-12-24T03:00:00.000000Z',
}

describe('applicantDisplay', () => {
  it('shows a purged applicant by id only', () => {
    const purgedApplicant = { ...APPLICANT, purged_at: '2026-12-01T00:00:00Z' }
    expect(isPurgedApplicant(purgedApplicant)).toBe(true)
    expect(isPurgedApplicant(APPLICANT)).toBe(false)
    expect(formatApplicantName(purgedApplicant)).toBe('Purged applicant #5')
    expect(formatApplicantName(APPLICANT)).toBe('Cruz, Ana Lim')
    expect(PURGED_CHIP.label).toBe('Purged')
  })

  it('builds list rows with dashes for blanks and a readable source', () => {
    expect(buildApplicantRows([{ ...APPLICANT, email: null }])).toEqual([
      { id: 5, name: 'Cruz, Ana Lim', email: '—', contact: '0917', source: 'Referral', created_at: 'Dec 24, 2026' },
    ])
    expect(buildApplicantRows(undefined)).toEqual([])
    expect(APPLICANT_SOURCE_OPTIONS.map((option) => option.value)).toEqual(['walk_in', 'referral', 'online_post'])
  })

  it('builds info items with dashes for blanks and the resume text only with a file', () => {
    expect(buildApplicantInfoItems(APPLICANT)).toEqual([
      { label: 'Email', value: 'ana@example.com' },
      { label: 'Contact', value: '0917' },
      { label: 'Address', value: '—' },
      { label: 'Source', value: 'Referral' },
      { label: 'Birth date', value: 'May 4, 1999' },
    ])
    expect(formatResumeText(APPLICANT)).toBe('cv.pdf (2 KB)')
    expect(formatResumeText({ ...APPLICANT, file_name: null })).toBe('')
  })

  it('builds a duplicate warning with both match labels and a link to the applicant', () => {
    const warningItems = buildDuplicateWarningItems([
      {
        id: 9,
        last_name: 'Cruz',
        first_name: 'Ana',
        email: 'ana@example.com',
        birth_date: '1999-05-04',
        matched_on: ['email', 'name_birth_date'],
      },
    ])
    expect(warningItems).toEqual([
      {
        key: 9,
        name: 'Cruz, Ana',
        detailText: 'ana@example.com · May 4, 1999',
        matchText: 'Same email · Same name and birth date',
        to: { name: 'ApplicantDetail', params: { applicantId: '9' } },
      },
    ])
  })

  it('keeps an unknown match raw and treats a non-array as no warnings', () => {
    const [warningItem] = buildDuplicateWarningItems([{ id: 1, last_name: 'A', first_name: 'B', matched_on: ['phone'] }])
    expect(warningItem.matchText).toBe('phone')
    expect(buildDuplicateWarningItems(null)).toEqual([])
  })

  it('builds the delete message with the applicant name', () => {
    expect(buildApplicantDeleteMessage(APPLICANT)).toBe('Delete Cruz, Ana Lim? This also removes the stored resume.')
  })
})
