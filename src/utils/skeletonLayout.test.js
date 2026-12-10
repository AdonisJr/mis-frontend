import { describe, it, expect } from 'vitest'
import {
  SKELETON_BAR_WIDTH_CLASSES,
  SKELETON_MAX_ROW_COUNT,
  buildBlankSkeletonColumns,
  buildSkeletonColumns,
  buildSkeletonKeys,
  buildSkeletonTableRows,
  clampSkeletonRowCount,
  pickSkeletonBarWidthClass,
} from '@/utils/skeletonLayout.js'

const THREE_COLUMNS = [{ key: 'a' }, { key: 'b' }, { key: 'c' }]

describe('clampSkeletonRowCount', () => {
  it('caps a long page at the maximum', () => {
    expect(clampSkeletonRowCount(15)).toBe(SKELETON_MAX_ROW_COUNT)
  })

  it('keeps a short count', () => {
    expect(clampSkeletonRowCount(3)).toBe(3)
  })

  it('raises zero and negatives to one', () => {
    expect(clampSkeletonRowCount(0)).toBe(1)
    expect(clampSkeletonRowCount(-2)).toBe(1)
  })

  it.each([undefined, NaN, 2.5])('gives the maximum for %s', (badCount) => {
    expect(clampSkeletonRowCount(badCount)).toBe(SKELETON_MAX_ROW_COUNT)
  })
})

describe('buildSkeletonKeys', () => {
  it('builds one key per item', () => {
    expect(buildSkeletonKeys(3)).toEqual(['skeleton-0', 'skeleton-1', 'skeleton-2'])
  })

  it.each([0, -1, '3'])('gives an empty list for %s', (badCount) => {
    expect(buildSkeletonKeys(badCount)).toEqual([])
  })
})

describe('buildBlankSkeletonColumns', () => {
  it('builds blank-label columns', () => {
    expect(buildBlankSkeletonColumns(2)).toEqual([
      { key: 'column-0', label: '' },
      { key: 'column-1', label: '' },
    ])
  })

  it('gives an empty list for a non-integer', () => {
    expect(buildBlankSkeletonColumns(1.5)).toEqual([])
  })
})

describe('pickSkeletonBarWidthClass', () => {
  it('gives five distinct widths along a row', () => {
    const widths = [0, 1, 2, 3, 4].map((columnIndex) => pickSkeletonBarWidthClass(columnIndex, 0))
    expect(new Set(widths).size).toBe(SKELETON_BAR_WIDTH_CLASSES.length)
  })

  it('cycles and shifts per row', () => {
    expect(pickSkeletonBarWidthClass(5, 0)).toBe(pickSkeletonBarWidthClass(0, 0))
    expect(pickSkeletonBarWidthClass(0, 1)).toBe(pickSkeletonBarWidthClass(1, 0))
    expect(pickSkeletonBarWidthClass(0, 0)).not.toBe(pickSkeletonBarWidthClass(0, 1))
  })
})

describe('buildSkeletonColumns', () => {
  it('maps alignment per column key', () => {
    const skeletonColumns = buildSkeletonColumns(THREE_COLUMNS, { b: 'end', c: 'center' })
    expect(skeletonColumns.map((column) => column.alignClass)).toEqual([
      'justify-start',
      'justify-end',
      'justify-center',
    ])
  })

  it('handles a non-array and a missing alignment map', () => {
    expect(buildSkeletonColumns(null)).toEqual([])
    const skeletonColumns = buildSkeletonColumns(THREE_COLUMNS)
    expect(skeletonColumns.every((column) => column.alignClass === 'justify-start')).toBe(true)
  })
})

describe('buildSkeletonTableRows', () => {
  const skeletonColumns = buildSkeletonColumns(THREE_COLUMNS, { c: 'end' })

  it('caps rows and copies alignment into every cell', () => {
    const rows = buildSkeletonTableRows(skeletonColumns, 15)
    expect(rows).toHaveLength(SKELETON_MAX_ROW_COUNT)
    expect(rows[0].key).toBe('skeleton-row-0')
    expect(rows[7].key).toBe('skeleton-row-7')
    expect(rows[0].cells).toHaveLength(3)
    expect(rows[3].cells[2].alignClass).toBe('justify-end')
  })

  it('varies the first cell width between rows', () => {
    const rows = buildSkeletonTableRows(skeletonColumns, 2)
    expect(rows[0].cells[0].widthClass).not.toBe(rows[1].cells[0].widthClass)
  })

  it('gives no rows for a non-array column list', () => {
    expect(buildSkeletonTableRows(undefined, 4)).toEqual([])
  })
})
