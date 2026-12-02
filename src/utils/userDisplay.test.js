import { describe, expect, it } from 'vitest'
import { buildUserInitials, extractFirstName } from '@/utils/userDisplay.js'

describe('extractFirstName', () => {
  it('takes the first word of a plain name', () => {
    expect(extractFirstName('  Ana  Reyes ')).toBe('Ana')
  })

  it('takes the first word after the comma', () => {
    expect(extractFirstName('Dela Cruz, Juan Pedro')).toBe('Juan')
  })

  it('returns an empty string for empty or non-string input', () => {
    expect(extractFirstName('')).toBe('')
    expect(extractFirstName(null)).toBe('')
    expect(extractFirstName(undefined)).toBe('')
  })

  it('returns the part before a trailing comma', () => {
    expect(extractFirstName('Santos,')).toBe('Santos')
  })
})

describe('buildUserInitials', () => {
  it('uses the two letters of a two-word name', () => {
    expect(buildUserInitials('Maria Santos')).toBe('MS')
  })

  it('uses the first and last words of a longer lower-case name', () => {
    expect(buildUserInitials('maria clara santos')).toBe('MS')
  })

  it('reorders the Last, First form', () => {
    expect(buildUserInitials('Dela Cruz, Juan')).toBe('JC')
  })

  it('gives one letter for one word and empty for no name', () => {
    expect(buildUserInitials('Ana')).toBe('A')
    expect(buildUserInitials('')).toBe('')
    expect(buildUserInitials(null)).toBe('')
    expect(buildUserInitials(undefined)).toBe('')
  })
})
