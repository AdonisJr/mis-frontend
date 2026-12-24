import { describe, it, expect } from 'vitest'
import { MONTHLY_REPORTS, MONTHLY_REPORT_KEYS, findMonthlyReport } from '@/utils/monthlyReportCatalog.js'

describe('monthlyReportCatalog', () => {
  it('has five keys, each with the full entry shape', () => {
    expect(MONTHLY_REPORT_KEYS).toEqual(['sss', 'philhealth', 'pagibig', 'loans', 'bir_1601c'])
    expect(findMonthlyReport('sss')).toMatchObject({ title: 'SSS contribution list', responseKey: 'sss_contribution_list', agencyKey: 'sss', isEmployeeReport: true })
    for (const reportKey of MONTHLY_REPORT_KEYS) {
      const reportEntry = MONTHLY_REPORTS[reportKey]
      expect(Array.isArray(reportEntry.screenColumns)).toBe(true)
      for (const functionKey of ['buildParams', 'buildRows', 'buildCsv', 'buildCsvFileName']) {
        expect(typeof reportEntry[functionKey]).toBe('function')
      }
    }
    expect(MONTHLY_REPORTS.bir_1601c.isEmployeeReport).toBe(false)
  })

  it('returns null for an unknown key', () => {
    expect(findMonthlyReport('payslips')).toBeNull()
    expect(findMonthlyReport(undefined)).toBeNull()
  })

  it('gives the loans report the agency filter and its own params', () => {
    const loansReport = findMonthlyReport('loans')
    expect(loansReport.hasAgencyFilter).toBe(true)
    expect(loansReport.buildParams({ year: '2030', month: '9', agency: 'sss' })).toEqual({ year: 2030, month: 9, agency: 'sss' })
    expect(findMonthlyReport('sss').hasAgencyFilter).toBe(false)
    expect(findMonthlyReport('sss').buildParams({ year: '2030', month: '9', agency: 'sss' })).toEqual({ year: 2030, month: 9 })
  })
})
