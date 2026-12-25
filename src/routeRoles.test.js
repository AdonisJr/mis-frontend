import { describe, it, expect } from 'vitest'
import {
  DASHBOARD_ACCOUNTING_ROLES,
  DASHBOARD_ATTENDANCE_ROLES,
  DASHBOARD_COLLECTIONS_ROLES,
  DASHBOARD_ENROLLMENT_ROLES,
  DISBURSEMENT_APPROVER_ROLES,
  STATUTORY_TABLE_ACTIVATOR_ROLES,
  PAYROLL_APPROVER_ROLES,
  HR_ROLES,
  BANK_ACCOUNT_PICKER_ROLES,
  REMITTANCE_ACCOUNTING_NAV_ROLES,
  REMITTANCE_PAYROLL_NAV_ROLES,
  PERIOD_ADMIN_ROLES,
  EMPLOYER_PROFILE_ROLES,
  LOGIN_ROLE_GRANTER_ROLES,
  ROUTE_ROLES,
} from '@/routeRoles.js'
import { ACCOUNTANT_ROLE, EMPLOYEE_ROLES, TEACHER_ROLE } from '@/utils/roleAccess.js'
import {
  ASSESSMENTS_ROUTE_NAME,
  ATTENDANCE_RECORDS_ROUTE_NAME,
  ATTENDANCE_TODAY_ROUTE_NAME,
  BANK_DEPOSITS_ROUTE_NAME,
  BANK_DEPOSIT_DETAIL_ROUTE_NAME,
  CHART_OF_ACCOUNTS_ROUTE_NAME,
  CLASS_LIST_ROUTE_NAME,
  CLASS_RECORD_ROUTE_NAME,
  CLASS_SCHEDULES_ROUTE_NAME,
  CLOSEOUTS_ROUTE_NAME,
  CLOSEOUT_DETAIL_ROUTE_NAME,
  DASHBOARD_ROUTE_NAME,
  DAY_END_ROUTE_NAME,
  GENERAL_LEDGER_ROUTE_NAME,
  GOVERNMENT_CLAIMS_ROUTE_NAME,
  GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME,
  GOVERNMENT_RECEIVABLES_ROUTE_NAME,
  PAYEES_ROUTE_NAME,
  DISBURSEMENT_VOUCHERS_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_CREATE_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_EDIT_ROUTE_NAME,
  CHECK_REGISTER_ROUTE_NAME,
  REMITTANCE_DUE_ROUTE_NAME,
  SSS_CONTRIBUTION_LIST_ROUTE_NAME,
  PHILHEALTH_REMITTANCE_ROUTE_NAME,
  PAGIBIG_CONTRIBUTIONS_ROUTE_NAME,
  LOAN_REMITTANCE_ROUTE_NAME,
  BIR_1601C_ROUTE_NAME,
  BIR_2316_ROUTE_NAME,
  BIR_2316_BATCH_ROUTE_NAME,
  ALPHALIST_ROUTE_NAME,
  EMPLOYER_PROFILE_ROUTE_NAME,
  ACCOUNTING_PERIODS_ROUTE_NAME,
  JOURNAL_ENTRIES_ROUTE_NAME,
  JOURNAL_ENTRY_CREATE_ROUTE_NAME,
  JOURNAL_ENTRY_DETAIL_ROUTE_NAME,
  JOURNAL_ENTRY_EDIT_ROUTE_NAME,
  MY_CLASSES_ROUTE_NAME,
  NOT_FOUND_ROUTE_NAME,
  PAYMENTS_ROUTE_NAME,
  PAYMENT_RECEIPT_ROUTE_NAME,
  POSTING_SETTINGS_ROUTE_NAME,
  TRIAL_BALANCE_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
  ROOMS_ROUTE_NAME,
  REPORT_CARD_ROUTE_NAME,
  PARENTS_ROUTE_NAME,
  RFID_CARDS_ROUTE_NAME,
  ROOT_ROUTE_NAME,
  SECTION_REPORT_CARDS_ROUTE_NAME,
  STATEMENT_OF_ACCOUNT_ROUTE_NAME,
  STUDENT_LEDGER_ROUTE_NAME,
  MISSING_REQUIREMENTS_ROUTE_NAME,
  REQUIREMENT_TYPES_ROUTE_NAME,
  DEPARTMENTS_ROUTE_NAME,
  EMPLOYEES_ROUTE_NAME,
  EMPLOYEE_DETAIL_ROUTE_NAME,
  EXPIRING_CONTRACTS_ROUTE_NAME,
  JOB_OPENINGS_ROUTE_NAME,
  JOB_OPENING_DETAIL_ROUTE_NAME,
  APPLICANTS_ROUTE_NAME,
  APPLICANT_DETAIL_ROUTE_NAME,
  ONBOARDING_CHECKLISTS_ROUTE_NAME,
  ONBOARDING_TEMPLATES_ROUTE_NAME,
  REVIEW_CYCLES_ROUTE_NAME,
  REVIEW_CYCLE_DETAIL_ROUTE_NAME,
  REVIEW_TEMPLATES_ROUTE_NAME,
  PERFORMANCE_REVIEW_ROUTE_NAME,
  MY_REVIEWS_ROUTE_NAME,
  REVIEW_QUEUE_ROUTE_NAME,
  REVIEW_QUEUE_REVIEW_ROUTE_NAME,
  DTR_ROUTE_NAME,
  TIME_CORRECTIONS_ROUTE_NAME,
  OVERTIME_REQUESTS_ROUTE_NAME,
  WORK_SCHEDULES_ROUTE_NAME,
  HOLIDAYS_ROUTE_NAME,
  TIMEKEEPING_SUMMARY_ROUTE_NAME,
  LEAVE_REQUESTS_ROUTE_NAME,
  LEAVE_BALANCES_ROUTE_NAME,
  LEAVE_TYPES_ROUTE_NAME,
  LEAVE_CALENDAR_ROUTE_NAME,
  STATUTORY_TABLES_ROUTE_NAME,
  STATUTORY_TABLE_VERSION_ROUTE_NAME,
  PAY_SCHEDULES_ROUTE_NAME,
  PAY_ITEM_TYPES_ROUTE_NAME,
  PAYROLL_RUNS_ROUTE_NAME,
  PAYROLL_RUN_DETAIL_ROUTE_NAME,
  PAYROLL_REGISTER_ROUTE_NAME,
  THIRTEENTH_MONTH_ROUTE_NAME,
  ANNUALIZATION_ROUTE_NAME,
  FINAL_PAYS_ROUTE_NAME,
  FINAL_PAY_DETAIL_ROUTE_NAME,
  CERTIFICATE_OF_EMPLOYMENT_ROUTE_NAME,
  HR_DOCUMENT_TYPES_ROUTE_NAME,
  POSITIONS_ROUTE_NAME,
  USER_ACCOUNTS_ROUTE_NAME,
  CHANGE_REQUESTS_ROUTE_NAME,
  MY_PROFILE_ROUTE_NAME,
  MY_PAYSLIPS_ROUTE_NAME,
  MY_LEAVE_ROUTE_NAME,
  MY_TIME_ROUTE_NAME,
  MY_DOCUMENTS_ROUTE_NAME,
  MY_NOTIFICATIONS_ROUTE_NAME,
  APPROVALS_ROUTE_NAME,
  CHANGE_PASSWORD_ROUTE_NAME,
  BENEFIT_PLANS_ROUTE_NAME,
  BENEFIT_PLAN_DETAIL_ROUTE_NAME,
  BENEFIT_ENROLLMENT_REPORT_ROUTE_NAME,
  BENEFIT_PREMIUM_SUMMARY_ROUTE_NAME,
  BENEFIT_COVERAGE_GAPS_ROUTE_NAME,
} from '@/routeNames.js'

const SELF_SERVICE_ROUTE_NAMES = [
  MY_PROFILE_ROUTE_NAME,
  MY_PAYSLIPS_ROUTE_NAME,
  MY_LEAVE_ROUTE_NAME,
  MY_TIME_ROUTE_NAME,
  MY_DOCUMENTS_ROUTE_NAME,
  MY_REVIEWS_ROUTE_NAME,
  MY_NOTIFICATIONS_ROUTE_NAME,
  APPROVALS_ROUTE_NAME,
  REVIEW_QUEUE_ROUTE_NAME,
  REVIEW_QUEUE_REVIEW_ROUTE_NAME,
  CHANGE_PASSWORD_ROUTE_NAME,
]

const GRADING_ROUTES = [CLASS_RECORD_ROUTE_NAME, REPORT_CARD_ROUTE_NAME, SECTION_REPORT_CARDS_ROUTE_NAME]
const TEACHER_FRIENDLY_ROUTES = [
  ...SELF_SERVICE_ROUTE_NAMES,
  ROOT_ROUTE_NAME,
  DASHBOARD_ROUTE_NAME,
  NOT_FOUND_ROUTE_NAME,
  MY_CLASSES_ROUTE_NAME,
  CLASS_LIST_ROUTE_NAME,
  ...GRADING_ROUTES,
]

const BILLING_READ_ROUTES = [
  ASSESSMENTS_ROUTE_NAME,
  STATEMENT_OF_ACCOUNT_ROUTE_NAME,
  PAYMENTS_ROUTE_NAME,
  STUDENT_LEDGER_ROUTE_NAME,
  PAYMENT_RECEIPT_ROUTE_NAME,
]
const ACCOUNTING_ROUTES = [
  CHART_OF_ACCOUNTS_ROUTE_NAME,
  JOURNAL_ENTRIES_ROUTE_NAME,
  JOURNAL_ENTRY_CREATE_ROUTE_NAME,
  JOURNAL_ENTRY_DETAIL_ROUTE_NAME,
  JOURNAL_ENTRY_EDIT_ROUTE_NAME,
  GENERAL_LEDGER_ROUTE_NAME,
  CLOSEOUTS_ROUTE_NAME,
  CLOSEOUT_DETAIL_ROUTE_NAME,
  BANK_DEPOSITS_ROUTE_NAME,
  BANK_DEPOSIT_DETAIL_ROUTE_NAME,
  GOVERNMENT_CLAIMS_ROUTE_NAME,
  GOVERNMENT_CLAIM_DETAIL_ROUTE_NAME,
  POSTING_SETTINGS_ROUTE_NAME,
  TRIAL_BALANCE_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
  GOVERNMENT_RECEIVABLES_ROUTE_NAME,
  PAYEES_ROUTE_NAME,
  DISBURSEMENT_VOUCHERS_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_CREATE_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_DETAIL_ROUTE_NAME,
  DISBURSEMENT_VOUCHER_EDIT_ROUTE_NAME,
  CHECK_REGISTER_ROUTE_NAME,
  ACCOUNTING_PERIODS_ROUTE_NAME,
]
const REPORT_ROUTES = [
  TRIAL_BALANCE_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
]
const GOVERNMENT_REPORT_ACCOUNTANT_ROUTES = [
  SSS_CONTRIBUTION_LIST_ROUTE_NAME,
  PHILHEALTH_REMITTANCE_ROUTE_NAME,
  PAGIBIG_CONTRIBUTIONS_ROUTE_NAME,
  LOAN_REMITTANCE_ROUTE_NAME,
  BIR_1601C_ROUTE_NAME,
  ALPHALIST_ROUTE_NAME,
]
const ACCOUNTANT_ROUTES = [
  ...SELF_SERVICE_ROUTE_NAMES,
  ROOT_ROUTE_NAME,
  DASHBOARD_ROUTE_NAME,
  NOT_FOUND_ROUTE_NAME,
  REMITTANCE_DUE_ROUTE_NAME,
  ...GOVERNMENT_REPORT_ACCOUNTANT_ROUTES,
  ...ACCOUNTING_ROUTES,
  ...BILLING_READ_ROUTES,
]

describe('ROUTE_ROLES', () => {
  it('lets every employee role open Root and NotFound', () => {
    expect(ROUTE_ROLES[ROOT_ROUTE_NAME]).toEqual(EMPLOYEE_ROLES)
    expect(ROUTE_ROLES[NOT_FOUND_ROUTE_NAME]).toEqual(EMPLOYEE_ROLES)
  })

  it('gives the Dashboard to every employee role', () => {
    expect(ROUTE_ROLES[DASHBOARD_ROUTE_NAME]).toEqual(EMPLOYEE_ROLES)
    expect(ROUTE_ROLES[DASHBOARD_ROUTE_NAME]).not.toContain('student')
    expect(ROUTE_ROLES[DASHBOARD_ROUTE_NAME]).not.toContain('parent')
  })

  it('declares the four dashboard group role lists', () => {
    expect(DASHBOARD_ATTENDANCE_ROLES).toEqual(['admin', 'registrar', 'teacher'])
    expect(DASHBOARD_ENROLLMENT_ROLES).toEqual(['admin', 'registrar'])
    expect(DASHBOARD_COLLECTIONS_ROLES).toEqual(['admin', 'cashier', 'accountant'])
    expect(DASHBOARD_ACCOUNTING_ROLES).toEqual(['admin', 'accountant'])
  })

  it('gives My classes and the class list to admin, registrar and teacher', () => {
    expect(ROUTE_ROLES[MY_CLASSES_ROUTE_NAME]).toEqual(['admin', 'registrar', 'teacher'])
    expect(ROUTE_ROLES[CLASS_LIST_ROUTE_NAME]).toEqual(['admin', 'registrar', 'teacher'])
  })

  it('keeps the cashier out of My classes and the class list', () => {
    expect(ROUTE_ROLES[MY_CLASSES_ROUTE_NAME]).not.toContain('cashier')
    expect(ROUTE_ROLES[CLASS_LIST_ROUTE_NAME]).not.toContain('cashier')
  })

  it('gives the class record and report card routes to admin, registrar and teacher, never the cashier', () => {
    for (const routeName of GRADING_ROUTES) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'registrar', 'teacher'])
      expect(ROUTE_ROLES[routeName]).not.toContain('cashier')
    }
  })

  it('keeps teacher out of every other route', () => {
    const otherRouteNames = Object.keys(ROUTE_ROLES).filter((routeName) => !TEACHER_FRIENDLY_ROUTES.includes(routeName))
    for (const routeName of otherRouteNames) {
      expect(ROUTE_ROLES[routeName]).not.toContain(TEACHER_ROLE)
    }
  })

  it('gives the self-service routes to every employee role including employee', () => {
    for (const routeName of SELF_SERVICE_ROUTE_NAMES) {
      expect(ROUTE_ROLES[routeName]).toEqual(EMPLOYEE_ROLES)
      expect(ROUTE_ROLES[routeName]).toContain('employee')
    }
  })

  it('keeps the employee role out of every other route', () => {
    const sharedRouteNames = [ROOT_ROUTE_NAME, DASHBOARD_ROUTE_NAME, NOT_FOUND_ROUTE_NAME, ...SELF_SERVICE_ROUTE_NAMES]
    const otherRouteNames = Object.keys(ROUTE_ROLES).filter((routeName) => !sharedRouteNames.includes(routeName))
    for (const routeName of otherRouteNames) {
      expect(ROUTE_ROLES[routeName]).not.toContain('employee')
    }
  })

  it('limits login granting to admin', () => {
    expect(LOGIN_ROLE_GRANTER_ROLES).toEqual(['admin'])
  })

  it('limits the disbursement approver to admin', () => {
    expect(DISBURSEMENT_APPROVER_ROLES).toEqual(['admin'])
  })

  it('limits the period admin actions to admin', () => {
    expect(PERIOD_ADMIN_ROLES).toEqual(['admin'])
  })

  it('limits Rooms to admin', () => {
    expect(ROUTE_ROLES[ROOMS_ROUTE_NAME]).toEqual(['admin'])
  })

  it('limits Class schedules to admin and registrar', () => {
    expect(ROUTE_ROLES[CLASS_SCHEDULES_ROUTE_NAME]).toEqual(['admin', 'registrar'])
  })

  it('gives Day-end to admin and cashier only', () => {
    expect(ROUTE_ROLES[DAY_END_ROUTE_NAME]).toEqual(['admin', 'cashier'])
    expect(ROUTE_ROLES[DAY_END_ROUTE_NAME]).not.toContain('registrar')
    expect(ROUTE_ROLES[DAY_END_ROUTE_NAME]).not.toContain('accountant')
    expect(ROUTE_ROLES[DAY_END_ROUTE_NAME]).not.toContain('teacher')
  })

  it('limits the chart of accounts to admin and accountant', () => {
    expect(ROUTE_ROLES[CHART_OF_ACCOUNTS_ROUTE_NAME]).toEqual(['admin', 'accountant'])
  })

  it('limits Posting settings to admin and accountant', () => {
    expect(ROUTE_ROLES[POSTING_SETTINGS_ROUTE_NAME]).toEqual(['admin', 'accountant'])
    expect(ROUTE_ROLES[POSTING_SETTINGS_ROUTE_NAME]).not.toContain('registrar')
    expect(ROUTE_ROLES[POSTING_SETTINGS_ROUTE_NAME]).not.toContain('cashier')
    expect(ROUTE_ROLES[POSTING_SETTINGS_ROUTE_NAME]).not.toContain('teacher')
  })

  it('limits the journal and general ledger routes to admin and accountant', () => {
    for (const routeName of ACCOUNTING_ROUTES) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'accountant'])
      expect(ROUTE_ROLES[routeName]).not.toContain('registrar')
      expect(ROUTE_ROLES[routeName]).not.toContain('cashier')
      expect(ROUTE_ROLES[routeName]).not.toContain('teacher')
    }
  })

  it('limits the four report routes to admin and accountant', () => {
    for (const routeName of REPORT_ROUTES) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'accountant'])
      expect(ROUTE_ROLES[routeName]).not.toContain('registrar')
      expect(ROUTE_ROLES[routeName]).not.toContain('cashier')
      expect(ROUTE_ROLES[routeName]).not.toContain('teacher')
    }
  })

  it('gives the five read-only Billing routes to admin, registrar, cashier and accountant', () => {
    for (const routeName of BILLING_READ_ROUTES) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'registrar', 'cashier', 'accountant'])
    }
  })

  it('keeps accountant out of every other route, Payment holds included', () => {
    const otherRouteNames = Object.keys(ROUTE_ROLES).filter((routeName) => !ACCOUNTANT_ROUTES.includes(routeName))
    expect(otherRouteNames).toContain('PaymentHolds')
    for (const routeName of otherRouteNames) {
      expect(ROUTE_ROLES[routeName]).not.toContain(ACCOUNTANT_ROLE)
    }
  })

  it('limits the HR routes to admin and hr', () => {
    const hrRouteNames = [
      CHANGE_REQUESTS_ROUTE_NAME,
      EMPLOYEES_ROUTE_NAME,
      EMPLOYEE_DETAIL_ROUTE_NAME,
      DEPARTMENTS_ROUTE_NAME,
      POSITIONS_ROUTE_NAME,
      HR_DOCUMENT_TYPES_ROUTE_NAME,
      EXPIRING_CONTRACTS_ROUTE_NAME,
      STATUTORY_TABLES_ROUTE_NAME,
      STATUTORY_TABLE_VERSION_ROUTE_NAME,
      PAY_SCHEDULES_ROUTE_NAME,
      PAY_ITEM_TYPES_ROUTE_NAME,
      PAYROLL_RUNS_ROUTE_NAME,
      PAYROLL_RUN_DETAIL_ROUTE_NAME,
      PAYROLL_REGISTER_ROUTE_NAME,
      DTR_ROUTE_NAME,
      TIME_CORRECTIONS_ROUTE_NAME,
      OVERTIME_REQUESTS_ROUTE_NAME,
      WORK_SCHEDULES_ROUTE_NAME,
      HOLIDAYS_ROUTE_NAME,
      TIMEKEEPING_SUMMARY_ROUTE_NAME,
      LEAVE_REQUESTS_ROUTE_NAME,
      LEAVE_BALANCES_ROUTE_NAME,
      LEAVE_TYPES_ROUTE_NAME,
      LEAVE_CALENDAR_ROUTE_NAME,
    ]
    expect(HR_ROLES).toEqual(['admin', 'hr'])
    for (const routeName of hrRouteNames) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
    }
  })

  it('limits the recruitment and onboarding routes to admin and hr', () => {
    const recruitmentRouteNames = [
      JOB_OPENINGS_ROUTE_NAME,
      JOB_OPENING_DETAIL_ROUTE_NAME,
      APPLICANTS_ROUTE_NAME,
      APPLICANT_DETAIL_ROUTE_NAME,
      ONBOARDING_CHECKLISTS_ROUTE_NAME,
      ONBOARDING_TEMPLATES_ROUTE_NAME,
    ]
    for (const routeName of recruitmentRouteNames) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits the benefits routes to admin and hr', () => {
    const benefitRouteNames = [
      BENEFIT_PLANS_ROUTE_NAME,
      BENEFIT_PLAN_DETAIL_ROUTE_NAME,
      BENEFIT_ENROLLMENT_REPORT_ROUTE_NAME,
      BENEFIT_PREMIUM_SUMMARY_ROUTE_NAME,
      BENEFIT_COVERAGE_GAPS_ROUTE_NAME,
    ]
    for (const routeName of benefitRouteNames) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher', 'employee']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits the performance routes to admin and hr', () => {
    const performanceRouteNames = [
      REVIEW_CYCLES_ROUTE_NAME,
      REVIEW_CYCLE_DETAIL_ROUTE_NAME,
      REVIEW_TEMPLATES_ROUTE_NAME,
      PERFORMANCE_REVIEW_ROUTE_NAME,
    ]
    for (const routeName of performanceRouteNames) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher', 'employee']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('gives Remittance due to admin, accountant and hr only', () => {
    expect(ROUTE_ROLES[REMITTANCE_DUE_ROUTE_NAME]).toEqual(['admin', 'accountant', 'hr'])
    for (const otherRole of ['registrar', 'cashier', 'teacher']) {
      expect(ROUTE_ROLES[REMITTANCE_DUE_ROUTE_NAME]).not.toContain(otherRole)
    }
    expect(REMITTANCE_ACCOUNTING_NAV_ROLES).toEqual(['admin', 'accountant'])
    expect(REMITTANCE_PAYROLL_NAV_ROLES).toEqual(['hr'])
  })

  it('gives the government reports to admin, accountant and hr, the 2316 pages to admin and hr, and the employer profile to admin', () => {
    const twoThreeOneSixRoutes = [BIR_2316_ROUTE_NAME, BIR_2316_BATCH_ROUTE_NAME]
    for (const routeName of GOVERNMENT_REPORT_ACCOUNTANT_ROUTES) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'accountant', 'hr'])
    }
    for (const routeName of twoThreeOneSixRoutes) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
    }
    expect(ROUTE_ROLES[EMPLOYER_PROFILE_ROUTE_NAME]).toEqual(['admin'])
    expect(EMPLOYER_PROFILE_ROLES).toEqual(['admin'])
    const governmentRoutes = [...GOVERNMENT_REPORT_ACCOUNTANT_ROUTES, ...twoThreeOneSixRoutes, EMPLOYER_PROFILE_ROUTE_NAME]
    expect(governmentRoutes).toHaveLength(9)
    for (const routeName of governmentRoutes) {
      for (const otherRole of ['registrar', 'cashier', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits the bank account picker to admin and accountant', () => {
    expect(BANK_ACCOUNT_PICKER_ROLES).toEqual(['admin', 'accountant'])
    expect(BANK_ACCOUNT_PICKER_ROLES).not.toContain('hr')
  })

  it('limits the statutory table routes to admin and hr', () => {
    for (const routeName of [STATUTORY_TABLES_ROUTE_NAME, STATUTORY_TABLE_VERSION_ROUTE_NAME]) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits the timekeeping routes to admin and hr', () => {
    const timekeepingRouteNames = [
      DTR_ROUTE_NAME,
      TIME_CORRECTIONS_ROUTE_NAME,
      OVERTIME_REQUESTS_ROUTE_NAME,
      WORK_SCHEDULES_ROUTE_NAME,
      HOLIDAYS_ROUTE_NAME,
      TIMEKEEPING_SUMMARY_ROUTE_NAME,
    ]
    for (const routeName of timekeepingRouteNames) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits the leave routes to admin and hr', () => {
    const leaveRouteNames = [
      LEAVE_REQUESTS_ROUTE_NAME,
      LEAVE_BALANCES_ROUTE_NAME,
      LEAVE_TYPES_ROUTE_NAME,
      LEAVE_CALENDAR_ROUTE_NAME,
    ]
    for (const routeName of leaveRouteNames) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits the pay setup routes to admin and hr', () => {
    for (const routeName of [PAY_SCHEDULES_ROUTE_NAME, PAY_ITEM_TYPES_ROUTE_NAME]) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits the year-end payroll routes to admin and hr', () => {
    const yearEndRouteNames = [THIRTEENTH_MONTH_ROUTE_NAME, ANNUALIZATION_ROUTE_NAME, FINAL_PAYS_ROUTE_NAME, FINAL_PAY_DETAIL_ROUTE_NAME, CERTIFICATE_OF_EMPLOYMENT_ROUTE_NAME]
    for (const routeName of yearEndRouteNames) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits the payroll run routes to admin and hr', () => {
    for (const routeName of [PAYROLL_RUNS_ROUTE_NAME, PAYROLL_RUN_DETAIL_ROUTE_NAME, PAYROLL_REGISTER_ROUTE_NAME]) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'hr'])
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('limits payroll approval to admin', () => {
    expect(PAYROLL_APPROVER_ROLES).toEqual(['admin'])
  })

  it('limits statutory table activation to admin', () => {
    expect(STATUTORY_TABLE_ACTIVATOR_ROLES).toEqual(['admin'])
  })

  it('limits User accounts to admin', () => {
    expect(ROUTE_ROLES[USER_ACCOUNTS_ROUTE_NAME]).toEqual(['admin'])
  })

  it('gives RFID Cards to admin and registrar only', () => {
    expect(ROUTE_ROLES[RFID_CARDS_ROUTE_NAME]).toEqual(['admin', 'registrar'])
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      expect(ROUTE_ROLES[RFID_CARDS_ROUTE_NAME]).not.toContain(otherRole)
    }
  })

  it('gives Parents to admin and registrar only', () => {
    expect(ROUTE_ROLES[PARENTS_ROUTE_NAME]).toEqual(['admin', 'registrar'])
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      expect(ROUTE_ROLES[PARENTS_ROUTE_NAME]).not.toContain(otherRole)
    }
  })

  it('gives both Attendance pages to admin and registrar only', () => {
    for (const routeName of [ATTENDANCE_TODAY_ROUTE_NAME, ATTENDANCE_RECORDS_ROUTE_NAME]) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'registrar'])
      for (const otherRole of ['cashier', 'teacher', 'accountant']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })

  it('gives Missing requirements and Requirement types to admin and registrar only', () => {
    for (const routeName of [MISSING_REQUIREMENTS_ROUTE_NAME, REQUIREMENT_TYPES_ROUTE_NAME]) {
      expect(ROUTE_ROLES[routeName]).toEqual(['admin', 'registrar'])
      for (const otherRole of ['cashier', 'teacher', 'accountant']) {
        expect(ROUTE_ROLES[routeName]).not.toContain(otherRole)
      }
    }
  })
})
