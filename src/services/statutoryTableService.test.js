import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  activateStatutoryTable,
  createStatutoryTable,
  deleteStatutoryTable,
  fetchContributionTimings,
  fetchStatutoryTable,
  fetchStatutoryTables,
  previewStatutoryContributions,
  updateContributionTimings,
  updateStatutoryTable,
} from '@/services/statutoryTableService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const ID_MESSAGE = 'A valid statutory table version id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('statutoryTableService', () => {
  it('lists versions with the params unchanged', async () => {
    http.get.mockResolvedValue({ data: { statutory_tables: [] } })
    await expect(fetchStatutoryTables({ agency: 'sss', page: 2 })).resolves.toEqual({ statutory_tables: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/statutory-tables', { params: { agency: 'sss', page: 2 } })
  })

  it('shows one version by id', async () => {
    http.get.mockResolvedValue({ data: { statutory_table: { id: 5 } } })
    await expect(fetchStatutoryTable(5)).resolves.toEqual({ statutory_table: { id: 5 } })
    expect(http.get).toHaveBeenCalledWith('/hr/statutory-tables/5')
  })

  it('creates a version from the copy payload', async () => {
    const copyPayload = { copy_from_version_id: 5, effective_from: '2026-01-01', effective_to: null, source_circular: 'C' }
    http.post.mockResolvedValue({ data: { statutory_table: { id: 6 } } })
    await expect(createStatutoryTable(copyPayload)).resolves.toEqual({ statutory_table: { id: 6 } })
    expect(http.post).toHaveBeenCalledWith('/hr/statutory-tables', copyPayload)
  })

  it('updates a version at its path with the body', async () => {
    const versionPayload = { effective_from: '2026-01-01', effective_to: null, source_circular: 'C', rows: [] }
    http.put.mockResolvedValue({ data: { statutory_table: { id: 5 } } })
    await expect(updateStatutoryTable(5, versionPayload)).resolves.toEqual({ statutory_table: { id: 5 } })
    expect(http.put).toHaveBeenCalledWith('/hr/statutory-tables/5', versionPayload)
  })

  it('deletes a version', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteStatutoryTable(5)
    expect(http.delete).toHaveBeenCalledWith('/hr/statutory-tables/5')
  })

  it('activates a version with no body', async () => {
    http.put.mockResolvedValue({ data: { statutory_table: { id: 5 } } })
    await expect(activateStatutoryTable(5)).resolves.toEqual({ statutory_table: { id: 5 } })
    expect(http.put).toHaveBeenCalledWith('/hr/statutory-tables/5/activate')
  })

  it('posts the preview payload', async () => {
    const previewPayload = { monthly_basic_salary: '25000.00', pay_date: '2026-01-01', frequency: 'monthly' }
    http.post.mockResolvedValue({ data: { preview: {} } })
    await expect(previewStatutoryContributions(previewPayload)).resolves.toEqual({ preview: {} })
    expect(http.post).toHaveBeenCalledWith('/hr/statutory-tables/preview', previewPayload)
  })

  it('reads the contribution timings', async () => {
    http.get.mockResolvedValue({ data: { contribution_timings: [] } })
    await expect(fetchContributionTimings()).resolves.toEqual({ contribution_timings: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/contribution-timings')
  })

  it('saves the contribution timings', async () => {
    const timingPayload = { sss: 'first', philhealth: 'second', pagibig: 'split' }
    http.put.mockResolvedValue({ data: { contribution_timings: [] } })
    await updateContributionTimings(timingPayload)
    expect(http.put).toHaveBeenCalledWith('/hr/contribution-timings', timingPayload)
  })

  it('rejects a bad id before any HTTP call', async () => {
    await expect(fetchStatutoryTable(0)).rejects.toThrow(ID_MESSAGE)
    await expect(updateStatutoryTable('5', {})).rejects.toThrow(ID_MESSAGE)
    await expect(deleteStatutoryTable(0)).rejects.toThrow(ID_MESSAGE)
    await expect(activateStatutoryTable('5')).rejects.toThrow(ID_MESSAGE)
    expect(http.get).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
