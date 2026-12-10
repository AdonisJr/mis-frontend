// Pure builders for the loading skeletons (mis-47): row cap, keys, bar widths, column alignment.
export const SKELETON_LOADING_LABEL = 'Loading'
export const SKELETON_MAX_ROW_COUNT = 8
export const SKELETON_ALIGN_END = 'end'
export const SKELETON_ALIGN_CENTER = 'center'

export const SKELETON_BAR_WIDTH_CLASSES = Object.freeze(['w-3/4', 'w-1/2', 'w-5/6', 'w-2/3', 'w-2/5'])

export const REPORT_SECTION_SKELETON_COLUMNS = Object.freeze([
  Object.freeze({ key: 'code', label: 'Code' }),
  Object.freeze({ key: 'account', label: 'Account' }),
  Object.freeze({ key: 'amount', label: 'Amount' }),
])

export const REPORT_CARD_SKELETON_COLUMNS = Object.freeze([
  Object.freeze({ key: 'subject', label: 'Subject' }),
  Object.freeze({ key: 'q1', label: 'Q1' }),
  Object.freeze({ key: 'q2', label: 'Q2' }),
  Object.freeze({ key: 'q3', label: 'Q3' }),
  Object.freeze({ key: 'q4', label: 'Q4' }),
  Object.freeze({ key: 'final', label: 'Final' }),
  Object.freeze({ key: 'remarks', label: 'Remarks' }),
])

const ALIGN_CLASSES = Object.freeze({
  [SKELETON_ALIGN_END]: 'justify-end',
  [SKELETON_ALIGN_CENTER]: 'justify-center',
})
const DEFAULT_ALIGN_CLASS = 'justify-start'

function isCount(value) {
  return Number.isInteger(value) && value >= 1
}

export function clampSkeletonRowCount(rowCount) {
  if (!Number.isInteger(rowCount)) return SKELETON_MAX_ROW_COUNT
  return Math.min(Math.max(rowCount, 1), SKELETON_MAX_ROW_COUNT)
}

export function buildSkeletonKeys(itemCount) {
  if (!isCount(itemCount)) return []
  return Array.from({ length: itemCount }, (_, index) => `skeleton-${index}`)
}

export function buildBlankSkeletonColumns(columnCount) {
  if (!isCount(columnCount)) return []
  return Array.from({ length: columnCount }, (_, index) => ({ key: `column-${index}`, label: '' }))
}

export function pickSkeletonBarWidthClass(columnIndex, rowIndex) {
  return SKELETON_BAR_WIDTH_CLASSES[(columnIndex + rowIndex) % SKELETON_BAR_WIDTH_CLASSES.length]
}

export function buildSkeletonColumns(columns, alignByKey = {}) {
  if (!Array.isArray(columns)) return []
  return columns.map((column) => ({
    key: column.key,
    label: column.label,
    alignClass: ALIGN_CLASSES[alignByKey[column.key]] ?? DEFAULT_ALIGN_CLASS,
  }))
}

function buildSkeletonRowCells(skeletonColumns, rowIndex) {
  return skeletonColumns.map((column, columnIndex) => ({
    key: column.key,
    alignClass: column.alignClass,
    widthClass: pickSkeletonBarWidthClass(columnIndex, rowIndex),
  }))
}

export function buildSkeletonTableRows(skeletonColumns, rowCount) {
  if (!Array.isArray(skeletonColumns)) return []
  return Array.from({ length: clampSkeletonRowCount(rowCount) }, (_, rowIndex) => ({
    key: `skeleton-row-${rowIndex}`,
    cells: buildSkeletonRowCells(skeletonColumns, rowIndex),
  }))
}
