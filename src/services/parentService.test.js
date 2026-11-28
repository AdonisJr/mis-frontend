import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createParent,
  deactivateParent,
  fetchParents,
  fetchStudentParents,
  linkStudentParent,
  reactivateParent,
  resetParentPassword,
  unlinkStudentParent,
} from '@/services/parentService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const PARENT_ID_MESSAGE = 'A valid parent id is required.'
const STUDENT_ID_MESSAGE = 'A valid student id is required.'
const PARENT = { id: 5, name: 'Maria Dela Cruz', mobile_number: '09171234567', status: 'must_change_password' }
const BAD_PARENT_IDS = [0, '5', null]
const BAD_STUDENT_IDS = [-1, '7']

beforeEach(() => {
  vi.clearAllMocks()
})

describe('fetchParents', () => {
  it('gets the list with the params and returns the response data', async () => {
    const listResponse = { parents: [PARENT], meta: { total: 1 } }
    http.get.mockResolvedValue({ data: listResponse })
    await expect(fetchParents({ page: 2, search: 'Maria' })).resolves.toEqual(listResponse)
    expect(http.get).toHaveBeenCalledWith('/parents', { params: { page: 2, search: 'Maria' } })
  })
})

describe('createParent', () => {
  it('posts the payload and returns the parent and temporary password', async () => {
    const createResponse = { parent: PARENT, temporary_password: 'Kx7mQ4pa' }
    const parentPayload = { name: 'Maria Dela Cruz', mobile_number: '09171234567', student_id: 7 }
    http.post.mockResolvedValue({ data: createResponse })
    await expect(createParent(parentPayload)).resolves.toEqual(createResponse)
    expect(http.post).toHaveBeenCalledWith('/parents', parentPayload)
  })
})

describe('resetParentPassword', () => {
  it('puts the password path with no body', async () => {
    http.put.mockResolvedValue({ data: { parent: PARENT, temporary_password: 'Rt9wHb3e' } })
    await expect(resetParentPassword(5)).resolves.toEqual({ parent: PARENT, temporary_password: 'Rt9wHb3e' })
    expect(http.put).toHaveBeenCalledWith('/parents/5/password')
  })
})

describe('deactivateParent', () => {
  it('puts the deactivate path with no body', async () => {
    http.put.mockResolvedValue({ data: { parent: PARENT } })
    await expect(deactivateParent(5)).resolves.toEqual({ parent: PARENT })
    expect(http.put).toHaveBeenCalledWith('/parents/5/deactivate')
  })
})

describe('reactivateParent', () => {
  it('puts the reactivate path with no body', async () => {
    http.put.mockResolvedValue({ data: { parent: PARENT } })
    await expect(reactivateParent(5)).resolves.toEqual({ parent: PARENT })
    expect(http.put).toHaveBeenCalledWith('/parents/5/reactivate')
  })
})

describe('fetchStudentParents', () => {
  it('gets the linked parents of a student', async () => {
    const linkedResponse = { parents: [{ ...PARENT, relationship: 'Mother' }] }
    http.get.mockResolvedValue({ data: linkedResponse })
    await expect(fetchStudentParents(7)).resolves.toEqual(linkedResponse)
    expect(http.get).toHaveBeenCalledWith('/students/7/parents')
  })
})

describe('linkStudentParent', () => {
  it('posts the mobile number and relationship', async () => {
    const linkPayload = { mobile_number: '09171234567', relationship: 'Mother' }
    http.post.mockResolvedValue({ data: { parent: PARENT } })
    await expect(linkStudentParent(7, linkPayload)).resolves.toEqual({ parent: PARENT })
    expect(http.post).toHaveBeenCalledWith('/students/7/parents', linkPayload)
  })
})

describe('unlinkStudentParent', () => {
  it('deletes the link', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await unlinkStudentParent(7, 5)
    expect(http.delete).toHaveBeenCalledWith('/students/7/parents/5')
  })
})

describe('id guards', () => {
  it('rejects a bad parent id and sends nothing', async () => {
    const parentFunctions = [resetParentPassword, deactivateParent, reactivateParent, (id) => unlinkStudentParent(7, id)]
    for (const parentFunction of parentFunctions) {
      for (const badId of BAD_PARENT_IDS) {
        await expect(parentFunction(badId)).rejects.toThrow(PARENT_ID_MESSAGE)
      }
    }
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })

  it('rejects a bad student id and sends nothing', async () => {
    const studentFunctions = [fetchStudentParents, (id) => linkStudentParent(id, {}), (id) => unlinkStudentParent(id, 5)]
    for (const studentFunction of studentFunctions) {
      for (const badId of BAD_STUDENT_IDS) {
        await expect(studentFunction(badId)).rejects.toThrow(STUDENT_ID_MESSAGE)
      }
    }
    expect(http.get).not.toHaveBeenCalled()
    expect(http.post).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})

describe('request failure', () => {
  it('rejects with the same error object', async () => {
    const requestError = new Error('Network Error')
    http.get.mockRejectedValue(requestError)
    await expect(fetchParents({ page: 1 })).rejects.toBe(requestError)
  })
})
