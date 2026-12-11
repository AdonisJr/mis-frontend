import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  deleteEmployeeDocument,
  fetchEmployeeDocumentFile,
  fetchEmployeeDocuments,
  uploadEmployeeDocument,
} from '@/services/employeeDocumentService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('employeeDocumentService', () => {
  it('lists the documents of an employee', async () => {
    http.get.mockResolvedValue({ data: { documents: [] } })
    await expect(fetchEmployeeDocuments(4)).resolves.toEqual({ documents: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/4/documents')
  })

  it('uploads a multipart form with the fields and the file', async () => {
    http.post.mockResolvedValue({ data: { document: { id: 1 } } })
    const pickedFile = new Blob(['x'], { type: 'application/pdf' })
    await uploadEmployeeDocument(4, {
      hr_document_type_id: 2,
      issue_date: '2026-01-01',
      expiry_date: null,
      remarks: 'ok',
      file: pickedFile,
    })
    const [path, formData] = http.post.mock.calls[0]
    expect(path).toBe('/hr/employees/4/documents')
    expect(formData.get('hr_document_type_id')).toBe('2')
    expect(formData.get('issue_date')).toBe('2026-01-01')
    expect(formData.get('remarks')).toBe('ok')
    expect(formData.has('expiry_date')).toBe(false)
    expect(formData.get('file')).toBeInstanceOf(Blob)
  })

  it('rejects an upload without a file', async () => {
    await expect(uploadEmployeeDocument(4, { hr_document_type_id: 2, file: null })).rejects.toThrow(
      'Choose a file to upload.',
    )
    expect(http.post).not.toHaveBeenCalled()
  })

  it('deletes a document on the top-level path', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteEmployeeDocument(5)
    expect(http.delete).toHaveBeenCalledWith('/hr/documents/5')
  })

  it('downloads a document as a blob', async () => {
    const fileBlob = new Blob(['x'])
    http.get.mockResolvedValue({ data: fileBlob })
    await expect(fetchEmployeeDocumentFile(5)).resolves.toBe(fileBlob)
    expect(http.get).toHaveBeenCalledWith('/hr/documents/5/file', { responseType: 'blob' })
  })

  it('rejects bad ids before any request', async () => {
    await expect(fetchEmployeeDocuments(0)).rejects.toThrow('A valid employee id is required.')
    await expect(deleteEmployeeDocument('5')).rejects.toThrow('A valid document id is required.')
    expect(http.get).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
