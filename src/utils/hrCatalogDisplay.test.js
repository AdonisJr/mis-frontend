import { describe, it, expect } from 'vitest'
import {
  DEPARTMENT_COLUMNS,
  HR_DOCUMENT_TYPE_COLUMNS,
  POSITION_COLUMNS,
  buildCatalogDeactivateMessage,
  buildCatalogDeleteMessage,
  buildCatalogReactivateMessage,
  formatDepartmentHead,
} from '@/utils/hrCatalogDisplay.js'

describe('catalog columns', () => {
  it('end with the status column', () => {
    expect(DEPARTMENT_COLUMNS.map((column) => column.key)).toEqual(['name', 'code', 'head', 'is_active'])
    expect(POSITION_COLUMNS.map((column) => column.key)).toEqual(['title', 'department', 'is_active'])
    expect(HR_DOCUMENT_TYPE_COLUMNS.map((column) => column.key)).toEqual(['name', 'description', 'is_active'])
    expect(Object.isFrozen(DEPARTMENT_COLUMNS)).toBe(true)
  })
})

describe('catalog messages', () => {
  it('name the record in each confirmation', () => {
    expect(buildCatalogDeactivateMessage('Science')).toContain('Science')
    expect(buildCatalogReactivateMessage('Science')).toContain('Science')
    expect(buildCatalogDeleteMessage('Science')).toContain('Science')
  })
})

describe('formatDepartmentHead', () => {
  it('formats the head name or shows the empty label', () => {
    expect(formatDepartmentHead({ head: { id: 1, employee_no: 'EMP-0001', first_name: 'Ana', last_name: 'Cruz' } })).toBe(
      'Cruz, Ana',
    )
    expect(formatDepartmentHead({ head: null })).toBe('—')
  })
})
