import { describe, it, expect } from 'vitest'
import {
  EMPLOYEE_DOCUMENT_COLUMNS,
  EMPLOYMENT_CONTRACT_COLUMNS,
  EXPIRING_CONTRACT_COLUMNS,
  EXPIRING_DAYS_OPTIONS,
  buildContractDeleteMessage,
  buildDocumentDeleteMessage,
  formatContractPeriod,
  formatFileCell,
} from '@/utils/employeeFileDisplay.js'

describe('column sets and days options', () => {
  it('lists the three column sets and the 30 and 60 day options', () => {
    expect(EMPLOYEE_DOCUMENT_COLUMNS.map((column) => column.key)).toEqual([
      'document_type',
      'issue_date',
      'expiry_date',
      'file',
      'remarks',
    ])
    expect(EMPLOYMENT_CONTRACT_COLUMNS.map((column) => column.key)).toEqual([
      'contract_type',
      'period',
      'position',
      'rate_at_signing',
      'file',
    ])
    expect(EXPIRING_CONTRACT_COLUMNS[0].key).toBe('employee')
    expect(EXPIRING_DAYS_OPTIONS).toEqual([
      { value: '30', label: 'Next 30 days' },
      { value: '60', label: 'Next 60 days' },
    ])
  })
})

describe('formatContractPeriod', () => {
  it('shows a closed period and an open-ended one', () => {
    expect(formatContractPeriod({ start_date: '2026-01-01', end_date: '2026-12-31' })).toBe('Jan 1, 2026 to Dec 31, 2026')
    expect(formatContractPeriod({ start_date: '2026-01-01', end_date: null })).toBe('Jan 1, 2026 to Open-ended')
  })
})

describe('formatFileCell', () => {
  it('shows the flat file name with its size', () => {
    expect(formatFileCell({ file_name: 'cv.pdf', file_size: 2048 })).toBe('cv.pdf (2 KB)')
    expect(formatFileCell({ file_name: '', file_size: 0 })).toBe('—')
  })
})

describe('delete messages', () => {
  it('name the document and the contract', () => {
    expect(buildDocumentDeleteMessage({ document_type: { name: 'Resume' }, file_name: 'cv.pdf' })).toContain('Resume')
    expect(buildContractDeleteMessage({ start_date: '2026-01-01', end_date: null, file_name: 'c.pdf' })).toContain('c.pdf')
  })
})
