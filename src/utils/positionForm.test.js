import { describe, it, expect } from 'vitest'
import {
  buildFormFromPosition,
  buildPositionPayload,
  createEmptyPositionForm,
  findPositionFormErrors,
} from '@/utils/positionForm.js'

describe('position form', () => {
  it('starts empty', () => {
    expect(createEmptyPositionForm()).toEqual({ title: '', department_id: '' })
    expect(buildFormFromPosition(undefined)).toEqual(createEmptyPositionForm())
  })

  it('reads the department id from the record', () => {
    expect(buildFormFromPosition({ title: 'Teacher I', department: { id: 3, name: 'Science' } })).toEqual({
      title: 'Teacher I',
      department_id: '3',
    })
  })

  it('requires a title up to 150 characters', () => {
    expect(findPositionFormErrors({ title: ' ' })).toHaveProperty('title')
    expect(findPositionFormErrors({ title: 'x'.repeat(151) })).toHaveProperty('title')
    expect(findPositionFormErrors({ title: 'x'.repeat(150) })).toEqual({})
  })

  it('builds a payload with a numeric or null department', () => {
    expect(buildPositionPayload({ title: ' Teacher ', department_id: '3' })).toEqual({ title: 'Teacher', department_id: 3 })
    expect(buildPositionPayload({ title: 'T', department_id: '' }).department_id).toBeNull()
  })
})
