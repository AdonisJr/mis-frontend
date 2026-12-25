import { describe, it, expect } from 'vitest'
import { buildDependentDeleteMessage, buildDependentRows, getRelationshipLabel } from '@/utils/dependentDisplay.js'

const DEPENDENT = {
  id: 2,
  last_name: 'Reyes',
  first_name: 'Ana',
  middle_name: null,
  relationship: 'child',
  birth_date: '2020-05-01',
  sex: 'female',
  is_pwd: true,
  is_covered: true,
}

describe('dependentDisplay', () => {
  it('labels relationships and keeps an unknown one raw', () => {
    expect(getRelationshipLabel('sibling')).toBe('Sibling')
    expect(getRelationshipLabel('cousin')).toBe('cousin')
  })

  it('builds rows with the coverage chip', () => {
    const [coveredRow, freeRow] = buildDependentRows([DEPENDENT, { ...DEPENDENT, id: 3, is_covered: false, is_pwd: false }])
    expect(coveredRow).toMatchObject({ name: 'Reyes, Ana', relationship: 'Child', birth_date: 'May 1, 2020', pwd: 'Yes' })
    expect(coveredRow.coverage.label).toBe('Covered')
    expect(freeRow).toMatchObject({ coverage: null, pwd: 'No' })
  })

  it('names the dependent in the delete message', () => {
    expect(buildDependentDeleteMessage(DEPENDENT)).toBe('Delete Reyes, Ana? This cannot be undone.')
  })
})
