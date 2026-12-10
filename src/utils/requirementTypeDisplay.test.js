import { describe, it, expect } from 'vitest'
import {
  ALL_LEVELS_TEXT,
  buildRequirementTypeDeactivateMessage,
  buildRequirementTypeDeleteMessage,
  buildRequirementTypeOptionLabel,
  buildRequirementTypeReactivateMessage,
  formatAppliesTo,
  formatRequirementGradeLevels,
  getActiveChip,
  getRequiredChip,
} from '@/utils/requirementTypeDisplay.js'

const PSA = { code: 'PSA', name: 'PSA Birth Certificate' }

describe('requirementTypeDisplay', () => {
  it('labels applies-to values and passes an unknown value through', () => {
    expect(formatAppliesTo('all')).toBe('All students')
    expect(formatAppliesTo('transferee')).toBe('Transferees')
    expect(formatAppliesTo('mystery')).toBe('mystery')
    expect(formatAppliesTo(null)).toBe('—')
  })

  it('says All levels for none, otherwise lists the names', () => {
    expect(formatRequirementGradeLevels({ grade_levels: [] })).toBe(ALL_LEVELS_TEXT)
    const gradeLevels = [{ name: 'Grade 7' }, { name: 'Grade 8' }]
    expect(formatRequirementGradeLevels({ grade_levels: gradeLevels })).toBe('Grade 7, Grade 8')
  })

  it('colours the required chip', () => {
    expect(getRequiredChip(true)).toEqual({ label: 'Required', colorClass: 'bg-warning-soft text-warning' })
    expect(getRequiredChip(false).label).toBe('Optional')
  })

  it('colours the active chip', () => {
    expect(getActiveChip(true).colorClass).toBe('bg-success-soft text-success')
    expect(getActiveChip(false).label).toBe('Inactive')
  })

  it('names the type in the three confirm texts', () => {
    expect(buildRequirementTypeDeactivateMessage(PSA)).toContain('PSA Birth Certificate')
    expect(buildRequirementTypeReactivateMessage(PSA)).toContain('PSA Birth Certificate')
    expect(buildRequirementTypeDeleteMessage(PSA)).toContain('PSA Birth Certificate')
    expect(buildRequirementTypeDeleteMessage(null)).toBe('')
  })

  it('builds the picker option label', () => {
    expect(buildRequirementTypeOptionLabel(PSA)).toBe('PSA — PSA Birth Certificate')
  })
})
