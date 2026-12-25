import { describe, it, expect } from 'vitest'
import {
  buildCoverageGapCsvFileName,
  buildCoverageGapParams,
  buildCoverageGapRows,
  buildEnrollmentReportCsv,
  buildEnrollmentReportCsvFileName,
  buildEnrollmentReportParams,
  buildEnrollmentReportRows,
  buildPremiumSummaryCsvFileName,
  buildPremiumSummaryRows,
  buildRunCountNote,
  createEnrollmentReportFilters,
} from '@/utils/benefitReportDisplay.js'

const EMPLOYEE = { id: 3, employee_no: 'E-3', last_name: 'Cruz', first_name: 'Jo', department: 'Registrar' }
const REPORT = {
  as_of: '2026-12-25',
  rows: [
    {
      enrollment_id: 9,
      employee: EMPLOYEE,
      member_no: '=X',
      effective_date: '2026-01-01',
      end_date: null,
      covered_dependents: [],
      monthly_premium: '1500.00',
      employee_share: '600.00',
      employer_share: '900.00',
    },
  ],
  totals: { enrollee_count: 1, dependent_count: 0, monthly_premium: '1500.00', employee_share: '600.00', employer_share: '900.00' },
}

describe('benefitReportDisplay', () => {
  it('builds params only with a plan and a valid date', () => {
    expect(buildEnrollmentReportParams(createEnrollmentReportFilters('2026-12-25', ''))).toBeNull()
    expect(buildEnrollmentReportParams({ benefit_plan_id: '4', as_of: 'bad' })).toBeNull()
    expect(buildEnrollmentReportParams(createEnrollmentReportFilters('2026-12-25', '4'))).toEqual({ benefit_plan_id: 4, as_of: '2026-12-25' })
    expect(buildCoverageGapParams('abc')).toBeNull()
    expect(buildCoverageGapParams('4')).toEqual({ benefit_plan_id: 4 })
  })

  it('builds the enrollment rows with a total row', () => {
    const [enrolleeRow, totalRow] = buildEnrollmentReportRows(REPORT)
    expect(enrolleeRow).toMatchObject({ employee: 'Cruz, Jo', end_date: '—', monthly_premium: '₱1,500.00', isTotal: false })
    expect(totalRow).toMatchObject({ employee: 'Total (1 enrollees)', dependents: '0 dependents', isTotal: true })
  })

  it('shows zero totals and blank shares when no rate is in force', () => {
    const shares = { monthly_premium: null, employee_share: null, employer_share: null }
    const zeros = { monthly_premium: '0.00', employee_share: '0.00', employer_share: '0.00' }
    const report = { ...REPORT, rows: [{ ...REPORT.rows[0], ...shares }], totals: { ...REPORT.totals, ...zeros } }
    const [enrolleeRow, totalRow] = buildEnrollmentReportRows(report)
    expect(enrolleeRow.employee_share).toBe('—')
    expect(totalRow.monthly_premium).toBe('₱0.00')
  })

  it('builds the summary rows and the run count note', () => {
    const figures = { enrollee_count: 2, employee_share: '1.00', employer_share: '2.00', total_premium: '3.00' }
    const summary = { run_count: 2, rows: [{ benefit_plan: { id: 4, type: 'hmo', provider: 'Maxicare', name: 'Gold' }, ...figures }], totals: figures }
    const [planRow, totalRow] = buildPremiumSummaryRows(summary)
    expect(planRow).toMatchObject({ plan: 'Maxicare — Gold', type: 'HMO', total_premium: '₱3.00' })
    expect(totalRow).toMatchObject({ plan: 'Total', isTotal: true })
    expect(buildRunCountNote(summary)).toBe('From 2 posted payroll runs.')
    expect(buildRunCountNote({ run_count: 0 })).toBe('No posted payroll runs in this month.')
  })

  it('links a coverage gap to the benefits tab and dashes a missing hire date', () => {
    const [gapRow] = buildCoverageGapRows({ rows: [{ employee: EMPLOYEE, employment_type: 'regular', hire_date: null }] })
    expect(gapRow).toMatchObject({ employment_type: 'Regular', hire_date: '—' })
    expect(gapRow.to).toEqual({ name: 'EmployeeDetail', params: { employeeId: '3' }, query: { tab: 'benefits' } })
  })

  it('writes CSV amounts without a peso sign and guards formula cells', () => {
    const [headerLine, firstLine] = buildEnrollmentReportCsv(REPORT).split('\r\n')
    expect(headerLine.startsWith('Employee no.,Employee,Member no.')).toBe(true)
    expect(firstLine).toBe('E-3,"Cruz, Jo",\'=X,2026-01-01,,None,1500.00,600.00,900.00')
  })

  it('names the CSV files', () => {
    expect(buildEnrollmentReportCsvFileName(REPORT)).toBe('benefit-enrollments-2026-12-25.csv')
    expect(buildPremiumSummaryCsvFileName({ month: '2026-12' })).toBe('benefit-premium-summary-2026-12.csv')
    expect(buildCoverageGapCsvFileName({ as_of: '2026-12-25' })).toBe('benefit-coverage-gaps-2026-12-25.csv')
  })
})
