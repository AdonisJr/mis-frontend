import { describe, it, expect } from 'vitest'
import {
  HIRE_FIELD_KEYS,
  buildHirePayload,
  createHireForm,
  findHireErrors,
  pickDefaultTemplateId,
} from '@/utils/hireForm.js'

const TODAY = '2026-12-24'

function buildValidForm(patch = {}) {
  const opening = { position: { id: 3 }, department: { id: 2 }, employment_type: 'regular' }
  return { ...createHireForm(opening, TODAY), pay_basis: 'monthly', rate: '15000', ...patch }
}

describe('hireForm', () => {
  it('pre-fills from the opening and lets HR pick when the position is gone', () => {
    expect(createHireForm({ position: { id: 3 }, department: { id: 2 }, employment_type: 'part_time' }, TODAY)).toEqual({
      hire_date: TODAY,
      position_id: '3',
      department_id: '2',
      employment_type: 'part_time',
      pay_basis: '',
      rate: '',
      onboarding_template_id: '',
    })
    const noPositionForm = createHireForm({ position: null, department: null, employment_type: 'regular' }, TODAY)
    expect(noPositionForm.position_id).toBe('')
    expect(findHireErrors({ ...noPositionForm, pay_basis: 'daily', rate: '500' }).position_id).toEqual(['Choose a value.'])
  })

  it('preselects the default template when one exists', () => {
    expect(pickDefaultTemplateId([{ id: 1, is_default: false }, { id: 2, is_default: true }])).toBe('2')
  })

  it('preselects nothing without a default template', () => {
    expect(pickDefaultTemplateId([{ id: 1, is_default: false }])).toBe('')
    expect(pickDefaultTemplateId(null)).toBe('')
  })

  it('refuses a rate of 0 and a missing pay basis', () => {
    expect(findHireErrors(buildValidForm({ rate: '0' })).rate).toEqual(['Enter a rate above 0 with at most 2 decimals.'])
    expect(findHireErrors(buildValidForm({ pay_basis: '' })).pay_basis).toEqual(['Choose a value.'])
    expect(findHireErrors(buildValidForm({ hire_date: '2026-02-30' })).hire_date).toEqual(['Enter a valid date.'])
    expect(findHireErrors(buildValidForm())).toEqual({})
  })

  it('formats the rate as two decimals', () => {
    expect(buildHirePayload(buildValidForm({ rate: '15000' })).rate).toBe('15000.00')
    expect(buildHirePayload(buildValidForm({ rate: '99.5' })).rate).toBe('99.50')
  })

  it('always sends the template key, null for no checklist', () => {
    const noChecklistPayload = buildHirePayload(buildValidForm({ onboarding_template_id: '' }))
    expect(Object.keys(noChecklistPayload).sort()).toEqual([...HIRE_FIELD_KEYS].sort())
    expect(noChecklistPayload.onboarding_template_id).toBeNull()
    expect(buildHirePayload(buildValidForm({ onboarding_template_id: '7' })).onboarding_template_id).toBe(7)
  })
})
