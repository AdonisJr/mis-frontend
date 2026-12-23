import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  PAYSLIP_EMAIL_SCOPE_ALL,
  PAYSLIP_EMAIL_SCOPE_FAILED,
  downloadPayslipFile,
  downloadRunPayslipsFile,
  fetchEmployeePayslips,
  fetchRunPayslips,
  generateRunPayslips,
  resendPayslipEmail,
  sendRunPayslipEmails,
} from '@/services/payslipService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))

const BAD_IDS = [0, '5', null]
const RUN_ID_MESSAGE = 'A valid payroll run id is required.'
const PAYSLIP_ID_MESSAGE = 'A valid payslip id is required.'

beforeEach(() => {
  vi.clearAllMocks()
})

describe('payslipService', () => {
  it('lists the payslips of a run', async () => {
    http.get.mockResolvedValue({ data: { payslips: [], is_mail_log_only: false } })
    await expect(fetchRunPayslips(5)).resolves.toEqual({ payslips: [], is_mail_log_only: false })
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-runs/5/payslips')
  })

  it('lists the payslips of an employee without params', async () => {
    http.get.mockResolvedValue({ data: { payslips: [{ id: 1 }] } })
    await expect(fetchEmployeePayslips(7)).resolves.toEqual({ payslips: [{ id: 1 }] })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/7/payslips')
  })

  it('downloads one payslip as a Blob', async () => {
    const fileBlob = new Blob(['pdf'])
    http.get.mockResolvedValue({ data: fileBlob })
    await expect(downloadPayslipFile(9)).resolves.toBe(fileBlob)
    expect(http.get).toHaveBeenCalledWith('/hr/payslips/9/file', { responseType: 'blob' })
  })

  it('downloads the batch file of a run as a Blob', async () => {
    const fileBlob = new Blob(['pdf'])
    http.get.mockResolvedValue({ data: fileBlob })
    await expect(downloadRunPayslipsFile(5)).resolves.toBe(fileBlob)
    expect(http.get).toHaveBeenCalledWith('/hr/payroll-runs/5/payslips/file', { responseType: 'blob' })
  })

  it('queues the payslip emails with the scope', async () => {
    http.post.mockResolvedValue({ data: { payslips: [] } })
    await expect(sendRunPayslipEmails(5, PAYSLIP_EMAIL_SCOPE_ALL)).resolves.toEqual({ payslips: [] })
    expect(http.post).toHaveBeenCalledWith('/hr/payroll-runs/5/payslip-emails', { scope: 'all' })
    await sendRunPayslipEmails(5, PAYSLIP_EMAIL_SCOPE_FAILED)
    expect(http.post).toHaveBeenLastCalledWith('/hr/payroll-runs/5/payslip-emails', { scope: 'failed' })
  })

  it('resends one payslip email with no body', async () => {
    http.post.mockResolvedValue({ data: { payslip: { payslip_id: 9 } } })
    await expect(resendPayslipEmail(9)).resolves.toEqual({ payslip: { payslip_id: 9 } })
    expect(http.post).toHaveBeenCalledWith('/hr/payslips/9/resend')
  })

  it('queues the generation of the missing payslips with no body', async () => {
    http.post.mockResolvedValue({ data: { payslips: [] } })
    await expect(generateRunPayslips(5)).resolves.toEqual({ payslips: [] })
    expect(http.post).toHaveBeenCalledWith('/hr/payroll-runs/5/payslips/generate')
  })

  it('rejects bad ids before any request', async () => {
    const idCalls = [
      [fetchRunPayslips, RUN_ID_MESSAGE],
      [downloadRunPayslipsFile, RUN_ID_MESSAGE],
      [(badId) => sendRunPayslipEmails(badId, 'all'), RUN_ID_MESSAGE],
      [generateRunPayslips, RUN_ID_MESSAGE],
      [fetchEmployeePayslips, 'A valid employee id is required.'],
      [downloadPayslipFile, PAYSLIP_ID_MESSAGE],
      [resendPayslipEmail, PAYSLIP_ID_MESSAGE],
    ]
    for (const [callService, message] of idCalls) {
      for (const badId of BAD_IDS) await expect(callService(badId)).rejects.toThrow(message)
    }
    expect(http.get).not.toHaveBeenCalled()
    expect(http.post).not.toHaveBeenCalled()
  })
})
