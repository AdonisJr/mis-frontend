import { describe, it, expect } from 'vitest'
import {
  buildEmployeeDocumentForm,
  createEmployeeDocumentForm,
  findEmployeeDocumentErrors,
} from '@/utils/employeeDocumentForm.js'

const MB = 1024 * 1024

function buildFile(name, size) {
  return { name, size }
}

function buildForm(changes = {}) {
  return { ...createEmployeeDocumentForm(), hr_document_type_id: '2', file: buildFile('cv.pdf', 1000), ...changes }
}

describe('createEmployeeDocumentForm', () => {
  it('starts blank with no file', () => {
    expect(createEmployeeDocumentForm()).toEqual({
      hr_document_type_id: '',
      issue_date: '',
      expiry_date: '',
      remarks: '',
      file: null,
    })
  })
})

describe('findEmployeeDocumentErrors', () => {
  it('requires a type and a file', () => {
    const errors = findEmployeeDocumentErrors(createEmployeeDocumentForm())
    expect(Object.keys(errors).sort()).toEqual(['file', 'hr_document_type_id'])
    expect(findEmployeeDocumentErrors(buildForm())).toEqual({})
  })

  it('accepts an expiry on the issue date and refuses the day before', () => {
    const sameDay = buildForm({ issue_date: '2026-01-10', expiry_date: '2026-01-10' })
    const dayBefore = buildForm({ issue_date: '2026-01-10', expiry_date: '2026-01-09' })
    expect(findEmployeeDocumentErrors(sameDay)).toEqual({})
    expect(findEmployeeDocumentErrors(dayBefore)).toHaveProperty('expiry_date')
  })

  it('limits remarks to 1000 characters', () => {
    expect(findEmployeeDocumentErrors(buildForm({ remarks: 'x'.repeat(1000) }))).toEqual({})
    expect(findEmployeeDocumentErrors(buildForm({ remarks: 'x'.repeat(1001) }))).toHaveProperty('remarks')
  })

  it('accepts exactly 5 MB, refuses 5 MB plus a byte and a .docx file', () => {
    expect(findEmployeeDocumentErrors(buildForm({ file: buildFile('a.pdf', 5 * MB) }))).toEqual({})
    expect(findEmployeeDocumentErrors(buildForm({ file: buildFile('a.pdf', 5 * MB + 1) }))).toHaveProperty('file')
    expect(findEmployeeDocumentErrors(buildForm({ file: buildFile('a.docx', 10) }))).toHaveProperty('file')
  })
})

describe('buildEmployeeDocumentForm', () => {
  it('converts the type id to a number and blanks to null while keeping the file', () => {
    const pickedFile = buildFile('cv.pdf', 10)
    expect(buildEmployeeDocumentForm(buildForm({ file: pickedFile, remarks: ' ok ' }))).toEqual({
      hr_document_type_id: 2,
      issue_date: null,
      expiry_date: null,
      remarks: 'ok',
      file: pickedFile,
    })
  })
})
