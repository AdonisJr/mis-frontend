import { describe, it, expect } from 'vitest'
import {
  DEFAULT_SCALE_LABELS,
  buildCopyName,
  buildTemplateDeleteMessage,
  buildTemplateRows,
  filterTemplateRows,
  getTemplateStateChip,
} from '@/utils/reviewTemplateDisplay.js'

const TEMPLATES = [
  { id: 1, name: 'Teaching staff', applies_to: 'Teachers', is_active: true, is_frozen: false, sections: [{ criteria: [{}, {}] }, { criteria: [{}] }] },
  { id: 2, name: 'Non-teaching', applies_to: null, is_active: false, is_frozen: false, sections: [] },
  { id: 3, name: 'Frozen one', applies_to: null, is_active: true, is_frozen: true, sections: [] },
]

describe('reviewTemplateDisplay', () => {
  it('ships the five default scale labels', () => {
    expect(DEFAULT_SCALE_LABELS).toHaveLength(5)
    expect(DEFAULT_SCALE_LABELS[4]).toBe('Outstanding')
  })

  it('chips frozen before inactive before active', () => {
    expect(getTemplateStateChip(TEMPLATES[2]).label).toBe('Frozen')
    expect(getTemplateStateChip(TEMPLATES[1]).label).toBe('Inactive')
    expect(getTemplateStateChip(TEMPLATES[0]).label).toBe('Active')
  })

  it('builds rows with the criteria count and the action record', () => {
    const [teachingRow, nonTeachingRow, frozenRow] = buildTemplateRows(TEMPLATES)
    expect(teachingRow.criteria).toBe(3)
    expect(nonTeachingRow.applies_to).toBe('—')
    expect(frozenRow.actionRecord).toEqual({ is_active: true, is_used: true })
    expect(buildTemplateRows(null)).toEqual([])
  })

  it('filters by search text and by active state', () => {
    const templateRows = buildTemplateRows(TEMPLATES)
    expect(filterTemplateRows(templateRows, { search: ' teaching staff ', status: '' }).map((row) => row.id)).toEqual([1])
    expect(filterTemplateRows(templateRows, { search: 'teachers', status: '' }).map((row) => row.id)).toEqual([1])
    expect(filterTemplateRows(templateRows, { search: '', status: 'inactive' }).map((row) => row.id)).toEqual([2])
    expect(filterTemplateRows(templateRows, { search: '', status: 'active' }).map((row) => row.id)).toEqual([1, 3])
  })

  it('names the copy and the delete message, cutting the copy name to 100', () => {
    expect(buildCopyName({ name: 'Teaching staff' })).toBe('Copy of Teaching staff')
    expect(buildCopyName({ name: 'x'.repeat(120) })).toHaveLength(100)
    expect(buildTemplateDeleteMessage({ name: 'A' })).toContain('"A"')
  })
})
