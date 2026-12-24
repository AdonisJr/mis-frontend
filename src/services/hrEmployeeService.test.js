import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createEmployeeLogin,
  createHrEmployee,
  deleteHrEmployee,
  fetchAllHrEmployees,
  fetchEmployeeAuditLogs,
  fetchHrEmployee,
  fetchHrEmployees,
  fetchLinkableUsers,
  linkEmployeeUser,
  revealEmployeeField,
  deleteEmployeeRfid,
  separateHrEmployee,
  unlinkEmployeeUser,
  updateEmployeeRfid,
  updateHrEmployee,
} from '@/services/hrEmployeeService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const ID_MESSAGE = 'A valid employee id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('employee reads', () => {
  it('lists the roster with the params unchanged', async () => {
    http.get.mockResolvedValue({ data: { employees: [] } })
    await expect(fetchHrEmployees({ page: 2, status: 'separated' })).resolves.toEqual({ employees: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/employees', { params: { page: 2, status: 'separated' } })
  })

  it('merges every page for the pickers', async () => {
    http.get.mockImplementation((_path, { params }) =>
      Promise.resolve({ data: { employees: [{ id: params.page }], meta: { last_page: 2 } } }),
    )
    await expect(fetchAllHrEmployees({})).resolves.toEqual({ employees: [{ id: 1 }, { id: 2 }] })
  })

  it('shows one employee', async () => {
    http.get.mockResolvedValue({ data: { employee: { id: 4 } } })
    await expect(fetchHrEmployee(4)).resolves.toEqual({ employee: { id: 4 } })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/4')
  })

  it('reads the linkable users and the audit rows', async () => {
    http.get.mockResolvedValue({ data: {} })
    await fetchLinkableUsers()
    await fetchEmployeeAuditLogs(4, { page: 2 })
    expect(http.get).toHaveBeenNthCalledWith(1, '/hr/linkable-users')
    expect(http.get).toHaveBeenNthCalledWith(2, '/hr/employees/4/audit-logs', { params: { page: 2 } })
  })
})

describe('employee writes', () => {
  it('creates, updates and deletes', async () => {
    http.post.mockResolvedValue({ data: { employee: { id: 9 } } })
    http.put.mockResolvedValue({ data: { employee: { id: 9 } } })
    http.delete.mockResolvedValue({ data: '' })
    await createHrEmployee({ last_name: 'Cruz' })
    await updateHrEmployee(9, { last_name: 'Cruz' })
    await deleteHrEmployee(9)
    expect(http.post).toHaveBeenCalledWith('/hr/employees', { last_name: 'Cruz' })
    expect(http.put).toHaveBeenCalledWith('/hr/employees/9', { last_name: 'Cruz' })
    expect(http.delete).toHaveBeenCalledWith('/hr/employees/9')
  })

  it('links and unlinks the login', async () => {
    http.put.mockResolvedValue({ data: {} })
    http.delete.mockResolvedValue({ data: {} })
    await linkEmployeeUser(9, 3)
    await unlinkEmployeeUser(9)
    expect(http.put).toHaveBeenCalledWith('/hr/employees/9/user', { user_id: 3 })
    expect(http.delete).toHaveBeenCalledWith('/hr/employees/9/user')
  })

  it('separates an employee', async () => {
    http.put.mockResolvedValue({ data: {} })
    await separateHrEmployee(9, { separation_date: '2026-12-01', separation_reason: 'Resigned' })
    expect(http.put).toHaveBeenCalledWith('/hr/employees/9/separate', {
      separation_date: '2026-12-01',
      separation_reason: 'Resigned',
    })
  })

  it('reveals one field with the field key in the body', async () => {
    http.post.mockResolvedValue({ data: { field: 'tin', value: '123456789' } })
    await expect(revealEmployeeField(9, 'tin')).resolves.toEqual({ field: 'tin', value: '123456789' })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/9/reveal', { field: 'tin' })
  })

  it('rejects a bad id before any request', async () => {
    await expect(fetchHrEmployee(0)).rejects.toThrow(ID_MESSAGE)
    await expect(revealEmployeeField('9', 'tin')).rejects.toThrow(ID_MESSAGE)
    expect(http.get).not.toHaveBeenCalled()
    expect(http.post).not.toHaveBeenCalled()
  })

  it('assigns a card UID to an employee and refuses a blank UID before HTTP', async () => {
    http.put.mockResolvedValue({ data: { employee: { id: 7 } } })
    await expect(updateEmployeeRfid(7, '04:A1')).resolves.toEqual({ employee: { id: 7 } })
    expect(http.put).toHaveBeenCalledWith('/hr/employees/7/rfid', { rfid: '04:A1' })
    http.put.mockClear()
    await expect(updateEmployeeRfid(7, ' ')).rejects.toThrow('A scanned card UID is required.')
    expect(http.put).not.toHaveBeenCalled()
  })

  it('removes the card of an employee', async () => {
    http.delete.mockResolvedValue({ data: { employee: { id: 7 } } })
    await deleteEmployeeRfid(7)
    expect(http.delete).toHaveBeenCalledWith('/hr/employees/7/rfid')
  })

  it('creates a login for an employee and rejects a bad id before HTTP', async () => {
    http.post.mockResolvedValue({ data: { employee: { id: 5 }, temporary_password: 'abcdefghij' } })
    await expect(createEmployeeLogin(5, { email: 'a@b.co' })).resolves.toEqual({
      employee: { id: 5 },
      temporary_password: 'abcdefghij',
    })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/5/login', { email: 'a@b.co' })
    await expect(createEmployeeLogin(0, {})).rejects.toThrow(ID_MESSAGE)
  })
})
