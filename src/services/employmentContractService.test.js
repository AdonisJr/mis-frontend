import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createEmploymentContract,
  deleteEmploymentContract,
  fetchEmploymentContractFile,
  fetchEmploymentContracts,
  fetchExpiringContracts,
} from '@/services/employmentContractService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('employmentContractService', () => {
  it('lists the contracts of an employee', async () => {
    http.get.mockResolvedValue({ data: { contracts: [] } })
    await expect(fetchEmploymentContracts(4)).resolves.toEqual({ contracts: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/4/contracts')
  })

  it('creates a multipart contract with the fields and the file', async () => {
    http.post.mockResolvedValue({ data: { contract: { id: 1 } } })
    await createEmploymentContract(4, {
      contract_type: 'regular',
      start_date: '2026-01-01',
      end_date: null,
      position_id: 3,
      rate_at_signing: '1000.00',
      remarks: null,
      file: new Blob(['x']),
    })
    const [path, formData] = http.post.mock.calls[0]
    expect(path).toBe('/hr/employees/4/contracts')
    expect(formData.get('contract_type')).toBe('regular')
    expect(formData.get('rate_at_signing')).toBe('1000.00')
    expect(formData.get('position_id')).toBe('3')
    expect(formData.has('end_date')).toBe(false)
    expect(formData.has('remarks')).toBe(false)
    expect(formData.get('file')).toBeInstanceOf(Blob)
  })

  it('rejects a contract without a file', async () => {
    await expect(createEmploymentContract(4, { contract_type: 'regular', file: null })).rejects.toThrow(
      'Choose a file to upload.',
    )
    expect(http.post).not.toHaveBeenCalled()
  })

  it('deletes a contract on the top-level path', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteEmploymentContract(5)
    expect(http.delete).toHaveBeenCalledWith('/hr/contracts/5')
  })

  it('downloads a contract as a blob', async () => {
    const fileBlob = new Blob(['x'])
    http.get.mockResolvedValue({ data: fileBlob })
    await expect(fetchEmploymentContractFile(5)).resolves.toBe(fileBlob)
    expect(http.get).toHaveBeenCalledWith('/hr/contracts/5/file', { responseType: 'blob' })
  })

  it('lists the expiring contracts with days and page', async () => {
    http.get.mockResolvedValue({ data: { contracts: [], meta: {} } })
    await fetchExpiringContracts({ days: 60, page: 2 })
    expect(http.get).toHaveBeenCalledWith('/hr/contracts/expiring', { params: { days: 60, page: 2 } })
  })

  it('rejects bad ids before any request', async () => {
    await expect(fetchEmploymentContracts(0)).rejects.toThrow('A valid employee id is required.')
    await expect(deleteEmploymentContract('5')).rejects.toThrow('A valid contract id is required.')
    expect(http.get).not.toHaveBeenCalled()
  })
})
