import { describe, it, expect } from 'vitest'
import {
  buildCertificateBody,
  buildCertificateIssueText,
  buildSignatoryLines,
  formatCertificateName,
} from '@/utils/certificateOfEmploymentDisplay.js'

const SCHOOL_NAME = 'SRPHS'

function buildCertificate(overrides) {
  return {
    employee_no: 'E-5',
    last_name: 'Reyes',
    first_name: 'Ana',
    middle_name: 'Cruz',
    suffix: null,
    position_title: 'Teacher I',
    department_name: 'Mathematics',
    employment_type: 'regular',
    employment_status: 'active',
    hire_date: '2020-06-01',
    separation_date: null,
    issue_date: '2026-12-24',
    ...overrides,
  }
}

describe('certificateOfEmploymentDisplay', () => {
  it('writes the name in natural order and skips empty parts', () => {
    expect(formatCertificateName(buildCertificate())).toBe('Ana Cruz Reyes')
    expect(formatCertificateName(buildCertificate({ middle_name: null, suffix: 'Jr.' }))).toBe('Ana Reyes Jr.')
  })

  it('states a still-employed certificate with the hire date', () => {
    expect(buildCertificateBody(buildCertificate(), SCHOOL_NAME)).toBe(
      'This is to certify that Ana Cruz Reyes (E-5) has been employed by SRPHS as Teacher I, Mathematics, on a regular basis since Jun 1, 2020 and is still employed.',
    )
  })

  it('states a separated certificate with both dates', () => {
    expect(buildCertificateBody(buildCertificate({ separation_date: '2026-12-01', employment_status: 'separated' }), SCHOOL_NAME)).toBe(
      'This is to certify that Ana Cruz Reyes (E-5) was employed by SRPHS as Teacher I, Mathematics, on a regular basis from Jun 1, 2020 to Dec 1, 2026.',
    )
  })

  it('shows a dash for a missing position, department or hire date', () => {
    const certificateBody = buildCertificateBody(buildCertificate({ position_title: null, department_name: null, hire_date: null }), SCHOOL_NAME)
    expect(certificateBody).toContain('as —, —, on a regular basis since —')
  })

  it('words the issue date and trims the signatory lines', () => {
    expect(buildCertificateIssueText(buildCertificate())).toBe('Issued on Dec 24, 2026.')
    expect(buildSignatoryLines({ name: '  Maria Santos ', title: ' HR Officer ' })).toEqual(['Maria Santos', 'HR Officer'])
    expect(buildSignatoryLines(null)).toEqual(['', ''])
  })
})
