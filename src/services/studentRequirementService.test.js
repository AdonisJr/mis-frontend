import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  deleteStudentRequirementFile,
  fetchStudentRequirementFile,
  fetchStudentRequirements,
  updateStudentRequirement,
  uploadStudentRequirementFile,
} from '@/services/studentRequirementService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const STUDENT_MESSAGE = 'A valid student id is required.'
const TYPE_MESSAGE = 'A valid requirement type id is required.'
const FILE_MESSAGE = 'Choose a file to upload.'
const REF = { studentId: 7, requirementTypeId: 9 }

beforeEach(() => {
  vi.clearAllMocks()
})

describe('studentRequirementService', () => {
  it('gets the checklist of a student', async () => {
    http.get.mockResolvedValue({ data: { requirements: [] } })
    await expect(fetchStudentRequirements(7)).resolves.toEqual({ requirements: [] })
    expect(http.get).toHaveBeenCalledWith('/students/7/requirements')
  })

  it('puts an item update with its body', async () => {
    http.put.mockResolvedValue({ data: { requirement: {} } })
    await updateStudentRequirement(REF, { status: 'waived' })
    expect(http.put).toHaveBeenCalledWith('/students/7/requirements/9', { status: 'waived' })
  })

  it('posts the file as FormData under the file field', async () => {
    http.post.mockResolvedValue({ data: { requirement: {} } })
    const pickedFile = new Blob(['x'], { type: 'application/pdf' })
    await uploadStudentRequirementFile(REF, pickedFile)
    const [path, fileForm] = http.post.mock.calls[0]
    expect(path).toBe('/students/7/requirements/9/file')
    expect(fileForm).toBeInstanceOf(FormData)
    expect(fileForm.get('file')).toBeInstanceOf(Blob)
  })

  it('deletes the file path', async () => {
    http.delete.mockResolvedValue({ data: { requirement: {} } })
    await deleteStudentRequirementFile(REF)
    expect(http.delete).toHaveBeenCalledWith('/students/7/requirements/9/file')
  })

  it('gets the file as a blob and returns it', async () => {
    const fileBlob = new Blob(['x'])
    http.get.mockResolvedValue({ data: fileBlob })
    await expect(fetchStudentRequirementFile(REF)).resolves.toBe(fileBlob)
    expect(http.get).toHaveBeenCalledWith('/students/7/requirements/9/file', { responseType: 'blob' })
  })

  it('refuses a bad student or type id before any request', async () => {
    await expect(fetchStudentRequirements(0)).rejects.toThrow(STUDENT_MESSAGE)
    await expect(updateStudentRequirement({ studentId: 'x', requirementTypeId: 9 }, {})).rejects.toThrow(STUDENT_MESSAGE)
    await expect(deleteStudentRequirementFile({ studentId: 7, requirementTypeId: 0 })).rejects.toThrow(TYPE_MESSAGE)
    await expect(fetchStudentRequirementFile(undefined)).rejects.toThrow(STUDENT_MESSAGE)
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })

  it('refuses a non-Blob upload before any request', async () => {
    for (const notAFile of [null, 'file.pdf', {}]) {
      await expect(uploadStudentRequirementFile(REF, notAFile)).rejects.toThrow(FILE_MESSAGE)
    }
    expect(http.post).not.toHaveBeenCalled()
  })

  it('lets a 422 rejection pass through unchanged', async () => {
    const validationError = { response: { status: 422, data: { errors: { file: ['x'] } } } }
    http.post.mockRejectedValue(validationError)
    await expect(uploadStudentRequirementFile(REF, new Blob(['x']))).rejects.toBe(validationError)
  })
})
