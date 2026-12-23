import { beforeEach, describe, expect, it, vi } from 'vitest'
import http from '@/services/http.js'
import {
  createAnnualizationRun,
  createFinalPayRun,
  createPreviousEmployerIncome,
  createTaxExemptionCeiling,
  createThirteenthMonthRun,
  deletePreviousEmployerIncome,
  fetchAllAnnualizationPreview,
  fetchAllThirteenthMonthPreview,
  fetchAnnualizationPreview,
  fetchCertificateOfEmployment,
  fetchFinalPay,
  fetchPreviousEmployerIncomes,
  fetchTaxAnnualizations,
  fetchTaxExemptionCeilings,
  fetchThirteenthMonthPreview,
  updatePreviousEmployerIncome,
} from '@/services/yearEndPayrollService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

const EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INCOME_ID_MESSAGE = 'A valid income id is required.'
const BAD_IDS = [0, -1, '5']

beforeEach(() => {
  vi.clearAllMocks()
})

describe('yearEndPayrollService', () => {
  it('reads the 13th-month preview with the params as is', async () => {
    http.get.mockResolvedValue({ data: { employees: [] } })
    await expect(fetchThirteenthMonthPreview({ year: 2026, percent: 50, page: 2 })).resolves.toEqual({ employees: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/thirteenth-month', { params: { year: 2026, percent: 50, page: 2 } })
  })

  it('creates a 13th-month run', async () => {
    http.post.mockResolvedValue({ data: { payroll_run: { id: 4 } } })
    const runPayload = { pay_date: '2026-12-20', percent: 50, employee_ids: [1] }
    await expect(createThirteenthMonthRun(runPayload)).resolves.toEqual({ payroll_run: { id: 4 } })
    expect(http.post).toHaveBeenCalledWith('/hr/thirteenth-month-runs', runPayload)
  })

  it('reads the annualization preview', async () => {
    http.get.mockResolvedValue({ data: { employees: [] } })
    await fetchAnnualizationPreview({ year: 2026, page: 1 })
    expect(http.get).toHaveBeenCalledWith('/hr/annualization', { params: { year: 2026, page: 1 } })
  })

  it('creates an annualization run', async () => {
    http.post.mockResolvedValue({ data: { payroll_run: { id: 5 } } })
    await createAnnualizationRun({ pay_date: '2026-12-31', employee_ids: [2] })
    expect(http.post).toHaveBeenCalledWith('/hr/annualization-runs', { pay_date: '2026-12-31', employee_ids: [2] })
  })

  it('lists the stored annualization results', async () => {
    http.get.mockResolvedValue({ data: { tax_annualizations: [] } })
    await fetchTaxAnnualizations({ year: 2026, page: 1 })
    expect(http.get).toHaveBeenCalledWith('/hr/tax-annualizations', { params: { year: 2026, page: 1 } })
  })

  it('lists the previous-employer incomes of one employee', async () => {
    http.get.mockResolvedValue({ data: { previous_employer_incomes: [] } })
    await fetchPreviousEmployerIncomes(7)
    expect(http.get).toHaveBeenCalledWith('/hr/employees/7/previous-employer-incomes')
  })

  it('creates a previous-employer income', async () => {
    http.post.mockResolvedValue({ data: { previous_employer_income: { id: 1 } } })
    await createPreviousEmployerIncome(7, { year: 2026 })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/7/previous-employer-incomes', { year: 2026 })
  })

  it('updates a previous-employer income', async () => {
    http.put.mockResolvedValue({ data: { previous_employer_income: { id: 3 } } })
    await updatePreviousEmployerIncome(3, { year: 2026 })
    expect(http.put).toHaveBeenCalledWith('/hr/previous-employer-incomes/3', { year: 2026 })
  })

  it('deletes a previous-employer income', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deletePreviousEmployerIncome(3)
    expect(http.delete).toHaveBeenCalledWith('/hr/previous-employer-incomes/3')
  })

  it('reads the final-pay summary', async () => {
    http.get.mockResolvedValue({ data: { final_pay: {} } })
    await expect(fetchFinalPay(9)).resolves.toEqual({ final_pay: {} })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/9/final-pay')
  })

  it('creates a final-pay run', async () => {
    http.post.mockResolvedValue({ data: { payroll_run: { id: 8 } } })
    await createFinalPayRun(9, { pay_date: '2026-12-30' })
    expect(http.post).toHaveBeenCalledWith('/hr/employees/9/final-pay', { pay_date: '2026-12-30' })
  })

  it('reads the certificate of employment', async () => {
    http.get.mockResolvedValue({ data: { certificate_of_employment: {} } })
    await fetchCertificateOfEmployment(9)
    expect(http.get).toHaveBeenCalledWith('/hr/employees/9/certificate-of-employment')
  })

  it('lists the tax exemption ceilings', async () => {
    http.get.mockResolvedValue({ data: { tax_exemption_ceilings: [] } })
    await fetchTaxExemptionCeilings()
    expect(http.get).toHaveBeenCalledWith('/hr/tax-exemption-ceilings')
  })

  it('creates a tax exemption ceiling', async () => {
    http.post.mockResolvedValue({ data: { tax_exemption_ceiling: { id: 2 } } })
    const ceilingPayload = { key: 'thirteenth_month_and_other_benefits', amount: '90000.00', effective_from: '2027-01-01' }
    await createTaxExemptionCeiling(ceilingPayload)
    expect(http.post).toHaveBeenCalledWith('/hr/tax-exemption-ceilings', ceilingPayload)
  })

  it('walks every 13th-month preview page and merges the employees', async () => {
    http.get
      .mockResolvedValueOnce({ data: { employees: [{ id: 1 }], meta: { last_page: 2 } } })
      .mockResolvedValueOnce({ data: { employees: [{ id: 2 }], meta: { last_page: 2 } } })
    await expect(fetchAllThirteenthMonthPreview({ year: 2026, percent: 50 })).resolves.toEqual([{ id: 1 }, { id: 2 }])
    expect(http.get).toHaveBeenNthCalledWith(1, '/hr/thirteenth-month', { params: { year: 2026, percent: 50, page: 1 } })
    expect(http.get).toHaveBeenNthCalledWith(2, '/hr/thirteenth-month', { params: { year: 2026, percent: 50, page: 2 } })
  })

  it('walks every annualization preview page and merges the employees', async () => {
    http.get
      .mockResolvedValueOnce({ data: { employees: [{ id: 1 }], meta: { last_page: 2 } } })
      .mockResolvedValueOnce({ data: { employees: [{ id: 2 }], meta: { last_page: 2 } } })
    await expect(fetchAllAnnualizationPreview({ year: 2026 })).resolves.toEqual([{ id: 1 }, { id: 2 }])
    expect(http.get).toHaveBeenNthCalledWith(1, '/hr/annualization', { params: { year: 2026, page: 1 } })
    expect(http.get).toHaveBeenNthCalledWith(2, '/hr/annualization', { params: { year: 2026, page: 2 } })
  })

  it('throws before any request for an invalid id', async () => {
    for (const badId of BAD_IDS) {
      await expect(fetchPreviousEmployerIncomes(badId)).rejects.toThrow(EMPLOYEE_ID_MESSAGE)
      await expect(createPreviousEmployerIncome(badId, {})).rejects.toThrow(EMPLOYEE_ID_MESSAGE)
      await expect(fetchFinalPay(badId)).rejects.toThrow(EMPLOYEE_ID_MESSAGE)
      await expect(createFinalPayRun(badId, {})).rejects.toThrow(EMPLOYEE_ID_MESSAGE)
      await expect(fetchCertificateOfEmployment(badId)).rejects.toThrow(EMPLOYEE_ID_MESSAGE)
      await expect(updatePreviousEmployerIncome(badId, {})).rejects.toThrow(INCOME_ID_MESSAGE)
      await expect(deletePreviousEmployerIncome(badId)).rejects.toThrow(INCOME_ID_MESSAGE)
    }
    expect(http.get).not.toHaveBeenCalled()
    expect(http.post).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })
})
