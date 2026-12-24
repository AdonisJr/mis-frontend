import { buildRemittanceParams } from '@/utils/remittanceDueDisplay.js'
import {
  BIR_1601C_SCREEN_COLUMNS,
  buildBir1601cCsv,
  buildBir1601cCsvFileName,
  buildBir1601cRows,
} from '@/utils/bir1601cLayout.js'
import {
  LOAN_REMITTANCE_SCREEN_COLUMNS,
  buildLoanRemittanceCsv,
  buildLoanRemittanceCsvFileName,
  buildLoanRemittanceParams,
  buildLoanRemittanceRows,
} from '@/utils/loanRemittanceLayout.js'
import {
  PAGIBIG_CONTRIBUTION_SCREEN_COLUMNS,
  buildPagibigContributionCsv,
  buildPagibigContributionCsvFileName,
  buildPagibigContributionRows,
} from '@/utils/pagibigContributionLayout.js'
import {
  PHILHEALTH_REMITTANCE_SCREEN_COLUMNS,
  buildPhilhealthRemittanceCsv,
  buildPhilhealthRemittanceCsvFileName,
  buildPhilhealthRemittanceRows,
} from '@/utils/philhealthRemittanceLayout.js'
import {
  SSS_CONTRIBUTION_SCREEN_COLUMNS,
  buildSssContributionCsv,
  buildSssContributionCsvFileName,
  buildSssContributionRows,
} from '@/utils/sssContributionLayout.js'

export const MONTHLY_REPORT_KEYS = Object.freeze(['sss', 'philhealth', 'pagibig', 'loans', 'bir_1601c'])

// mirrors the be report response keys; one entry per monthly government report
export const MONTHLY_REPORTS = Object.freeze({
  sss: Object.freeze({
    title: 'SSS contribution list',
    responseKey: 'sss_contribution_list',
    agencyKey: 'sss',
    isEmployeeReport: true,
    hasAgencyFilter: false,
    screenColumns: SSS_CONTRIBUTION_SCREEN_COLUMNS,
    buildParams: buildRemittanceParams,
    buildRows: buildSssContributionRows,
    buildCsv: buildSssContributionCsv,
    buildCsvFileName: buildSssContributionCsvFileName,
  }),
  philhealth: Object.freeze({
    title: 'PhilHealth remittance',
    responseKey: 'philhealth_remittance',
    agencyKey: 'philhealth',
    isEmployeeReport: true,
    hasAgencyFilter: false,
    screenColumns: PHILHEALTH_REMITTANCE_SCREEN_COLUMNS,
    buildParams: buildRemittanceParams,
    buildRows: buildPhilhealthRemittanceRows,
    buildCsv: buildPhilhealthRemittanceCsv,
    buildCsvFileName: buildPhilhealthRemittanceCsvFileName,
  }),
  pagibig: Object.freeze({
    title: 'Pag-IBIG MCRF',
    responseKey: 'pagibig_contributions',
    agencyKey: 'pagibig',
    isEmployeeReport: true,
    hasAgencyFilter: false,
    screenColumns: PAGIBIG_CONTRIBUTION_SCREEN_COLUMNS,
    buildParams: buildRemittanceParams,
    buildRows: buildPagibigContributionRows,
    buildCsv: buildPagibigContributionCsv,
    buildCsvFileName: buildPagibigContributionCsvFileName,
  }),
  loans: Object.freeze({
    title: 'Loan remittance',
    responseKey: 'loan_remittance',
    agencyKey: 'sss',
    isEmployeeReport: true,
    hasAgencyFilter: true,
    screenColumns: LOAN_REMITTANCE_SCREEN_COLUMNS,
    buildParams: buildLoanRemittanceParams,
    buildRows: buildLoanRemittanceRows,
    buildCsv: buildLoanRemittanceCsv,
    buildCsvFileName: buildLoanRemittanceCsvFileName,
  }),
  bir_1601c: Object.freeze({
    title: 'BIR 1601-C worksheet',
    responseKey: 'bir_1601c',
    agencyKey: 'bir',
    isEmployeeReport: false,
    hasAgencyFilter: false,
    screenColumns: BIR_1601C_SCREEN_COLUMNS,
    buildParams: buildRemittanceParams,
    buildRows: buildBir1601cRows,
    buildCsv: buildBir1601cCsv,
    buildCsvFileName: buildBir1601cCsvFileName,
  }),
})

export function findMonthlyReport(reportKey) {
  return MONTHLY_REPORT_KEYS.includes(reportKey) ? MONTHLY_REPORTS[reportKey] : null
}
