import { describe, it, expect } from 'vitest'
import {
  buildEmploymentContractForm,
  createEmploymentContractForm,
  findEmploymentContractErrors,
} from '@/utils/employmentContractForm.js'

function buildForm(changes = {}) {
  return {
    ...createEmploymentContractForm(),
    contract_type: 'regular',
    start_date: '2026-01-01',
    rate_at_signing: '25000',
    file: { name: 'contract.pdf', size: 1000 },
    ...changes,
  }
}

describe('createEmploymentContractForm', () => {
  it('starts blank with no file', () => {
    expect(createEmploymentContractForm().file).toBeNull()
    expect(createEmploymentContractForm().contract_type).toBe('')
  })
})

describe('findEmploymentContractErrors', () => {
  it('accepts a valid open-ended contract', () => {
    expect(findEmploymentContractErrors(buildForm())).toEqual({})
  })

  it('requires the start date, type, rate and file', () => {
    const errors = findEmploymentContractErrors(createEmploymentContractForm())
    expect(Object.keys(errors).sort()).toEqual(['contract_type', 'file', 'rate_at_signing', 'start_date'])
    expect(errors.file).toEqual(['Choose a file to upload.'])
  })

  it('accepts an end date on the start date and refuses the day before', () => {
    expect(findEmploymentContractErrors(buildForm({ end_date: '2026-01-01' }))).toEqual({})
    expect(findEmploymentContractErrors(buildForm({ end_date: '2025-12-31' }))).toHaveProperty('end_date')
  })

  it('refuses a zero rate and remarks over 1000 characters', () => {
    expect(findEmploymentContractErrors(buildForm({ rate_at_signing: '0' }))).toHaveProperty('rate_at_signing')
    expect(findEmploymentContractErrors(buildForm({ remarks: 'x'.repeat(1001) }))).toHaveProperty('remarks')
    expect(findEmploymentContractErrors(buildForm({ remarks: 'x'.repeat(1000) }))).toEqual({})
  })
})

describe('buildEmploymentContractForm', () => {
  it('formats the rate, converts the position and nulls blanks', () => {
    const contractFile = { name: 'contract.pdf', size: 10 }
    expect(buildEmploymentContractForm(buildForm({ position_id: '4', file: contractFile }))).toEqual({
      contract_type: 'regular',
      start_date: '2026-01-01',
      end_date: null,
      position_id: 4,
      rate_at_signing: '25000.00',
      remarks: null,
      file: contractFile,
    })
  })
})
