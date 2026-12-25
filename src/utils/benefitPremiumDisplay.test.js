import { describe, it, expect } from 'vitest'
import {
  NO_RATE_TEXT,
  buildRateSummaryText,
  buildShareSplitText,
  buildShareTexts,
  formatPremiumAmount,
  formatSharePercent,
} from '@/utils/benefitPremiumDisplay.js'

const RATE = {
  member_premium: '1500.00',
  dependent_premium: '1200.00',
  employer_share_percent: '60.00',
  employee_share_percent: '40.00',
}

describe('benefitPremiumDisplay', () => {
  it('formats premium amounts, including zero and a missing figure', () => {
    expect(formatPremiumAmount('1500.00')).toBe('₱1,500.00')
    expect(formatPremiumAmount('0.00')).toBe('₱0.00')
    expect(formatPremiumAmount(null)).toBe('—')
  })

  it('formats share percents', () => {
    expect(formatSharePercent('60.00')).toBe('60.00%')
    expect(formatSharePercent('0.00')).toBe('0.00%')
    expect(formatSharePercent('abc')).toBe('—')
  })

  it('summarises a rate and says when none is in force', () => {
    expect(buildRateSummaryText(RATE)).toBe('₱1,500.00 per member · ₱1,200.00 per dependent')
    expect(buildRateSummaryText(null)).toBe(NO_RATE_TEXT)
  })

  it('describes the share split', () => {
    expect(buildShareSplitText(RATE)).toBe('Employer 60.00% · Employee 40.00%')
    expect(buildShareSplitText(null)).toBe('')
  })

  it('shows dashes for an enrollment without shares', () => {
    expect(buildShareTexts({ monthly_premium: null, employee_share: null, employer_share: null })).toEqual({
      monthlyPremiumText: '—',
      employeeShareText: '—',
      employerShareText: '—',
    })
  })

  it('shows be figures as given, even when they do not add up', () => {
    expect(buildShareTexts({ monthly_premium: '100.00', employee_share: '30.00', employer_share: '50.00' })).toEqual({
      monthlyPremiumText: '₱100.00',
      employeeShareText: '₱30.00',
      employerShareText: '₱50.00',
    })
  })
})
