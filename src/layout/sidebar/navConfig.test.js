import { describe, it, expect } from 'vitest'
import { NAV_ITEMS, buildNavRows, findNavGroupLabel, hideHeadOnlyItems, isMeRouteName, listVisibleNavItems } from '@/layout/sidebar/navConfig.js'
import {
  APPROVALS_ROUTE_NAME,
  CHANGE_REQUESTS_ROUTE_NAME,
  MY_DOCUMENTS_ROUTE_NAME,
  MY_LEAVE_ROUTE_NAME,
  MY_NOTIFICATIONS_ROUTE_NAME,
  MY_PAYSLIPS_ROUTE_NAME,
  MY_PROFILE_ROUTE_NAME,
  MY_TIME_ROUTE_NAME,
  ASSESSMENTS_ROUTE_NAME,
  ATTENDANCE_RECORDS_ROUTE_NAME,
  ATTENDANCE_TODAY_ROUTE_NAME,
  CHART_OF_ACCOUNTS_ROUTE_NAME,
  BANK_DEPOSITS_ROUTE_NAME,
  GOVERNMENT_CLAIMS_ROUTE_NAME,
  GOVERNMENT_RECEIVABLES_ROUTE_NAME,
  PAYEES_ROUTE_NAME,
  DISBURSEMENT_VOUCHERS_ROUTE_NAME,
  CHECK_REGISTER_ROUTE_NAME,
  REMITTANCE_DUE_ROUTE_NAME,
  SSS_CONTRIBUTION_LIST_ROUTE_NAME,
  PHILHEALTH_REMITTANCE_ROUTE_NAME,
  PAGIBIG_CONTRIBUTIONS_ROUTE_NAME,
  LOAN_REMITTANCE_ROUTE_NAME,
  BIR_1601C_ROUTE_NAME,
  BIR_2316_ROUTE_NAME,
  ALPHALIST_ROUTE_NAME,
  EMPLOYER_PROFILE_ROUTE_NAME,
  ACCOUNTING_PERIODS_ROUTE_NAME,
  CLASS_SCHEDULES_ROUTE_NAME,
  CLOSEOUTS_ROUTE_NAME,
  DAY_END_ROUTE_NAME,
  CURRICULUM_ROUTE_NAME,
  DASHBOARD_ROUTE_NAME,
  ENROLLMENT_ROUTE_NAME,
  MISSING_REQUIREMENTS_ROUTE_NAME,
  REQUIREMENT_TYPES_ROUTE_NAME,
  EMPLOYEES_ROUTE_NAME,
  DEPARTMENTS_ROUTE_NAME,
  EXPIRING_CONTRACTS_ROUTE_NAME,
  BENEFIT_PLANS_ROUTE_NAME,
  JOB_OPENINGS_ROUTE_NAME,
  APPLICANTS_ROUTE_NAME,
  ONBOARDING_CHECKLISTS_ROUTE_NAME,
  ONBOARDING_TEMPLATES_ROUTE_NAME,
  REVIEW_CYCLES_ROUTE_NAME,
  REVIEW_TEMPLATES_ROUTE_NAME,
  MY_REVIEWS_ROUTE_NAME,
  REVIEW_QUEUE_ROUTE_NAME,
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
  PAY_SCHEDULES_ROUTE_NAME,
  PAY_ITEM_TYPES_ROUTE_NAME,
  PAYROLL_RUNS_ROUTE_NAME,
  THIRTEENTH_MONTH_ROUTE_NAME,
  ANNUALIZATION_ROUTE_NAME,
  FINAL_PAYS_ROUTE_NAME,
  HR_DOCUMENT_TYPES_ROUTE_NAME,
  POSITIONS_ROUTE_NAME,
  USER_ACCOUNTS_ROUTE_NAME,
  GENERAL_LEDGER_ROUTE_NAME,
  JOURNAL_ENTRIES_ROUTE_NAME,
  MY_CLASSES_ROUTE_NAME,
  PAYMENTS_ROUTE_NAME,
  PAYMENT_HOLDS_ROUTE_NAME,
  PARENTS_ROUTE_NAME,
  RFID_CARDS_ROUTE_NAME,
  POSTING_SETTINGS_ROUTE_NAME,
  ROOMS_ROUTE_NAME,
  SECTIONS_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  TRIAL_BALANCE_ROUTE_NAME,
} from '@/routeNames.js'

const GOVERNMENT_REPORT_NAV_NAMES = [
  SSS_CONTRIBUTION_LIST_ROUTE_NAME,
  PHILHEALTH_REMITTANCE_ROUTE_NAME,
  PAGIBIG_CONTRIBUTIONS_ROUTE_NAME,
  LOAN_REMITTANCE_ROUTE_NAME,
  BIR_1601C_ROUTE_NAME,
  BIR_2316_ROUTE_NAME,
  ALPHALIST_ROUTE_NAME,
  EMPLOYER_PROFILE_ROUTE_NAME,
]
const ACCOUNTANT_GOVERNMENT_NAMES = GOVERNMENT_REPORT_NAV_NAMES.filter(
  (routeName) => routeName !== BIR_2316_ROUTE_NAME && routeName !== EMPLOYER_PROFILE_ROUTE_NAME,
)

const REPORT_ROUTE_NAMES = [
  TRIAL_BALANCE_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
]

const ME_NAV_NAMES = [
  MY_PROFILE_ROUTE_NAME,
  MY_PAYSLIPS_ROUTE_NAME,
  MY_LEAVE_ROUTE_NAME,
  MY_TIME_ROUTE_NAME,
  MY_DOCUMENTS_ROUTE_NAME,
  MY_REVIEWS_ROUTE_NAME,
  MY_NOTIFICATIONS_ROUTE_NAME,
  APPROVALS_ROUTE_NAME,
  REVIEW_QUEUE_ROUTE_NAME,
]

function listRouteNames(userRoles) {
  return listVisibleNavItems(NAV_ITEMS, userRoles).map((navItem) => navItem.routeName)
}

describe('listVisibleNavItems', () => {
  it('shows a teacher-only user the Dashboard and My classes', () => {
    const visibleItems = listVisibleNavItems(NAV_ITEMS, ['teacher'])
    expect(visibleItems.map((navItem) => navItem.routeName)).toEqual([DASHBOARD_ROUTE_NAME, ...ME_NAV_NAMES, MY_CLASSES_ROUTE_NAME])
    expect(buildNavRows(visibleItems).map((navRow) => navRow.key)).toEqual([
      'Dashboard',
      'heading-Me',
      ...ME_NAV_NAMES,
      'heading-Academics',
      MY_CLASSES_ROUTE_NAME,
    ])
  })

  it('shows the Dashboard first to every employee role and to nobody else', () => {
    for (const employeeRole of ['admin', 'registrar', 'cashier', 'accountant', 'hr', 'teacher', 'employee']) {
      expect(listRouteNames([employeeRole])[0]).toBe(DASHBOARD_ROUTE_NAME)
    }
    expect(listRouteNames(['student'])).toEqual([])
  })

  it('keeps the registrar menu unchanged when the user is also a teacher', () => {
    expect(listRouteNames(['registrar', 'teacher'])).toEqual(listRouteNames(['registrar']))
    expect(listRouteNames(['registrar']).length).toBeGreaterThan(0)
  })

  it('adds only My classes to the cashier menu when the user is also a teacher', () => {
    const cashierRouteNames = listRouteNames(['cashier'])
    expect(cashierRouteNames.length).toBeGreaterThan(0)
    expect(listRouteNames(['cashier', 'teacher']).filter((routeName) => routeName !== MY_CLASSES_ROUTE_NAME)).toEqual(cashierRouteNames)
    expect(listRouteNames(['cashier', 'teacher'])).toContain(MY_CLASSES_ROUTE_NAME)
  })

  it('puts Rooms right after Sections in Setup, for admin only', () => {
    const sectionsIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === SECTIONS_ROUTE_NAME)
    const roomsItem = NAV_ITEMS[sectionsIndex + 1]
    expect(roomsItem.routeName).toBe(ROOMS_ROUTE_NAME)
    expect(roomsItem.group).toBe('Setup')
    expect(listRouteNames(['admin'])).toContain(ROOMS_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).not.toContain(ROOMS_ROUTE_NAME)
  })

  it('puts Class schedules right after Curriculum in Academics, for admin and registrar', () => {
    const curriculumIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === CURRICULUM_ROUTE_NAME)
    const classSchedulesItem = NAV_ITEMS[curriculumIndex + 1]
    expect(classSchedulesItem.routeName).toBe(CLASS_SCHEDULES_ROUTE_NAME)
    expect(classSchedulesItem.group).toBe('Academics')
    expect(listRouteNames(['admin'])).toContain(CLASS_SCHEDULES_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).toContain(CLASS_SCHEDULES_ROUTE_NAME)
    expect(listRouteNames(['cashier'])).not.toContain(CLASS_SCHEDULES_ROUTE_NAME)
    expect(listRouteNames(['teacher'])).not.toContain(CLASS_SCHEDULES_ROUTE_NAME)
  })

  it('puts My classes right after Class schedules in Academics, for admin, registrar and teacher', () => {
    const classSchedulesIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === CLASS_SCHEDULES_ROUTE_NAME)
    const myClassesItem = NAV_ITEMS[classSchedulesIndex + 1]
    expect(myClassesItem.routeName).toBe(MY_CLASSES_ROUTE_NAME)
    expect(myClassesItem.group).toBe('Academics')
    expect(listRouteNames(['admin'])).toContain(MY_CLASSES_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).toContain(MY_CLASSES_ROUTE_NAME)
    expect(listRouteNames(['teacher'])).toContain(MY_CLASSES_ROUTE_NAME)
    expect(listRouteNames(['cashier'])).not.toContain(MY_CLASSES_ROUTE_NAME)
  })

  it('keeps RFID Cards under People after User accounts, for admin and registrar', () => {
    const employeesIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === USER_ACCOUNTS_ROUTE_NAME)
    const rfidCardsItem = NAV_ITEMS[employeesIndex + 1]
    expect(rfidCardsItem.routeName).toBe(RFID_CARDS_ROUTE_NAME)
    expect(rfidCardsItem.group).toBe('People')
    expect(listRouteNames(['admin'])).toContain(RFID_CARDS_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).toContain(RFID_CARDS_ROUTE_NAME)
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      expect(listRouteNames([otherRole])).not.toContain(RFID_CARDS_ROUTE_NAME)
    }
  })

  it('puts Parents under People right after RFID Cards, for admin and registrar', () => {
    const rfidIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === RFID_CARDS_ROUTE_NAME)
    const parentsItem = NAV_ITEMS[rfidIndex + 1]
    expect(parentsItem.routeName).toBe(PARENTS_ROUTE_NAME)
    expect(parentsItem.group).toBe('People')
    expect(listRouteNames(['admin'])).toContain(PARENTS_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).toContain(PARENTS_ROUTE_NAME)
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      expect(listRouteNames([otherRole])).not.toContain(PARENTS_ROUTE_NAME)
    }
  })

  it('puts the Me group right after Dashboard for every employee role, Approvals and Review queue head-only', () => {
    for (const employeeRole of ['admin', 'registrar', 'cashier', 'accountant', 'hr', 'teacher', 'employee']) {
      const visibleItems = listVisibleNavItems(NAV_ITEMS, [employeeRole])
      expect(visibleItems.slice(1, 10).map((navItem) => navItem.routeName)).toEqual(ME_NAV_NAMES)
      expect(visibleItems.filter((navItem) => navItem.isHeadOnly).map((navItem) => navItem.routeName)).toEqual([APPROVALS_ROUTE_NAME, REVIEW_QUEUE_ROUTE_NAME])
    }
  })

  it('hides head-only items unless the user is a department head', () => {
    const visibleItems = listVisibleNavItems(NAV_ITEMS, ['employee'])
    expect(hideHeadOnlyItems(visibleItems, true)).toEqual(visibleItems)
    expect(hideHeadOnlyItems(visibleItems, false).map((navItem) => navItem.routeName)).not.toContain(APPROVALS_ROUTE_NAME)
    expect(hideHeadOnlyItems(visibleItems, false).map((navItem) => navItem.routeName)).not.toContain(REVIEW_QUEUE_ROUTE_NAME)
    expect(hideHeadOnlyItems(visibleItems, undefined)).toHaveLength(visibleItems.length - 2)
    expect(hideHeadOnlyItems('nope', true)).toEqual([])
  })

  it('recognises Me route names only', () => {
    for (const routeName of ME_NAV_NAMES) expect(isMeRouteName(routeName)).toBe(true)
    expect(isMeRouteName(DASHBOARD_ROUTE_NAME)).toBe(false)
    expect(isMeRouteName(undefined)).toBe(false)
  })

  it('shows an employee-only user the Dashboard and the Me group', () => {
    expect(listRouteNames(['employee'])).toEqual([DASHBOARD_ROUTE_NAME, ...ME_NAV_NAMES])
  })

  it('returns an empty list for non-array items', () => {
    expect(listVisibleNavItems(null, ['admin'])).toEqual([])
    expect(listVisibleNavItems(undefined, ['admin'])).toEqual([])
  })

  it('puts the HR group after Parents for admin and hr only', () => {
    const parentsIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === PARENTS_ROUTE_NAME)
    const hrItems = NAV_ITEMS.slice(parentsIndex + 1, parentsIndex + 7)
    expect(hrItems.map((navItem) => navItem.routeName)).toEqual([
      EMPLOYEES_ROUTE_NAME,
      CHANGE_REQUESTS_ROUTE_NAME,
      DEPARTMENTS_ROUTE_NAME,
      POSITIONS_ROUTE_NAME,
      HR_DOCUMENT_TYPES_ROUTE_NAME,
      EXPIRING_CONTRACTS_ROUTE_NAME,
    ])
    expect(hrItems.every((navItem) => navItem.group === 'HR')).toBe(true)
    for (const hrRole of ['admin', 'hr']) {
      expect(listRouteNames([hrRole])).toContain(EMPLOYEES_ROUTE_NAME)
    }
    for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
      expect(listRouteNames([otherRole])).not.toContain(EMPLOYEES_ROUTE_NAME)
    }
  })

  it('puts Benefits right after Expiring contracts in HR, for admin and hr only', () => {
    const expiringAt = NAV_ITEMS.findIndex((navItem) => navItem.routeName === EXPIRING_CONTRACTS_ROUTE_NAME)
    expect(NAV_ITEMS[expiringAt + 1]).toMatchObject({ group: 'HR', routeName: BENEFIT_PLANS_ROUTE_NAME })
    for (const hrRole of ['admin', 'hr']) expect(listRouteNames([hrRole])).toContain(BENEFIT_PLANS_ROUTE_NAME)
    for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher', 'employee']) {
      expect(listRouteNames([otherRole])).not.toContain(BENEFIT_PLANS_ROUTE_NAME)
    }
  })

  it('puts the Recruitment group between HR and Timekeeping, for admin and hr only', () => {
    const benefitsIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === BENEFIT_PLANS_ROUTE_NAME)
    const recruitmentItems = NAV_ITEMS.slice(benefitsIndex + 1, benefitsIndex + 5)
    const recruitmentRouteNames = [
      JOB_OPENINGS_ROUTE_NAME,
      APPLICANTS_ROUTE_NAME,
      ONBOARDING_CHECKLISTS_ROUTE_NAME,
      ONBOARDING_TEMPLATES_ROUTE_NAME,
    ]
    expect(recruitmentItems.map((navItem) => navItem.routeName)).toEqual(recruitmentRouteNames)
    expect(recruitmentItems.every((navItem) => navItem.group === 'Recruitment')).toBe(true)
    expect(NAV_ITEMS[benefitsIndex + 5].routeName).toBe(REVIEW_CYCLES_ROUTE_NAME)
    for (const recruitmentRole of ['admin', 'hr']) {
      for (const routeName of recruitmentRouteNames) expect(listRouteNames([recruitmentRole])).toContain(routeName)
    }
    for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
      for (const routeName of recruitmentRouteNames) expect(listRouteNames([otherRole])).not.toContain(routeName)
    }
  })

  it('shows an hr-only user the Dashboard and the HR group', () => {
    expect(listRouteNames(['hr'])).toEqual([
      DASHBOARD_ROUTE_NAME,
      ...ME_NAV_NAMES,
      EMPLOYEES_ROUTE_NAME,
      CHANGE_REQUESTS_ROUTE_NAME,
      DEPARTMENTS_ROUTE_NAME,
      POSITIONS_ROUTE_NAME,
      HR_DOCUMENT_TYPES_ROUTE_NAME,
      EXPIRING_CONTRACTS_ROUTE_NAME,
      BENEFIT_PLANS_ROUTE_NAME,
      JOB_OPENINGS_ROUTE_NAME,
      APPLICANTS_ROUTE_NAME,
      ONBOARDING_CHECKLISTS_ROUTE_NAME,
      ONBOARDING_TEMPLATES_ROUTE_NAME,
      REVIEW_CYCLES_ROUTE_NAME,
      REVIEW_TEMPLATES_ROUTE_NAME,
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
      PAYROLL_RUNS_ROUTE_NAME,
      THIRTEENTH_MONTH_ROUTE_NAME,
      ANNUALIZATION_ROUTE_NAME,
      FINAL_PAYS_ROUTE_NAME,
      STATUTORY_TABLES_ROUTE_NAME,
      PAY_SCHEDULES_ROUTE_NAME,
      PAY_ITEM_TYPES_ROUTE_NAME,
      REMITTANCE_DUE_ROUTE_NAME,
      ...GOVERNMENT_REPORT_NAV_NAMES.filter((routeName) => routeName !== EMPLOYER_PROFILE_ROUTE_NAME),
    ])
  })

  it('puts the Performance group between Recruitment and Timekeeping, for admin and hr only', () => {
    const templatesIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === ONBOARDING_TEMPLATES_ROUTE_NAME)
    const performanceItems = NAV_ITEMS.slice(templatesIndex + 1, templatesIndex + 3)
    const performanceRouteNames = [REVIEW_CYCLES_ROUTE_NAME, REVIEW_TEMPLATES_ROUTE_NAME]
    expect(performanceItems.map((navItem) => navItem.routeName)).toEqual(performanceRouteNames)
    expect(performanceItems.every((navItem) => navItem.group === 'Performance')).toBe(true)
    expect(NAV_ITEMS[templatesIndex + 3].routeName).toBe(DTR_ROUTE_NAME)
    for (const performanceRole of ['admin', 'hr']) {
      for (const routeName of performanceRouteNames) expect(listRouteNames([performanceRole])).toContain(routeName)
    }
    for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher', 'employee']) {
      for (const routeName of performanceRouteNames) expect(listRouteNames([otherRole])).not.toContain(routeName)
    }
  })

  it('puts the Timekeeping group between HR and Payroll, for admin and hr only', () => {
    const templatesIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === REVIEW_TEMPLATES_ROUTE_NAME)
    const timekeepingItems = NAV_ITEMS.slice(templatesIndex + 1, templatesIndex + 7)
    const timekeepingRouteNames = [
      DTR_ROUTE_NAME,
      TIME_CORRECTIONS_ROUTE_NAME,
      OVERTIME_REQUESTS_ROUTE_NAME,
      WORK_SCHEDULES_ROUTE_NAME,
      HOLIDAYS_ROUTE_NAME,
      TIMEKEEPING_SUMMARY_ROUTE_NAME,
    ]
    expect(timekeepingItems.map((navItem) => navItem.routeName)).toEqual(timekeepingRouteNames)
    expect(timekeepingItems.every((navItem) => navItem.group === 'Timekeeping')).toBe(true)
    for (const timekeepingRole of ['admin', 'hr']) {
      for (const routeName of timekeepingRouteNames) expect(listRouteNames([timekeepingRole])).toContain(routeName)
    }
    for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
      for (const routeName of timekeepingRouteNames) expect(listRouteNames([otherRole])).not.toContain(routeName)
    }
  })

  it('puts the Leave group between Timekeeping and Payroll, for admin and hr only', () => {
    const summaryIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === TIMEKEEPING_SUMMARY_ROUTE_NAME)
    const leaveItems = NAV_ITEMS.slice(summaryIndex + 1, summaryIndex + 5)
    const leaveRouteNames = [
      LEAVE_REQUESTS_ROUTE_NAME,
      LEAVE_BALANCES_ROUTE_NAME,
      LEAVE_TYPES_ROUTE_NAME,
      LEAVE_CALENDAR_ROUTE_NAME,
    ]
    expect(leaveItems.map((navItem) => navItem.routeName)).toEqual(leaveRouteNames)
    expect(leaveItems.every((navItem) => navItem.group === 'Leave')).toBe(true)
    for (const leaveRole of ['admin', 'hr']) {
      for (const routeName of leaveRouteNames) expect(listRouteNames([leaveRole])).toContain(routeName)
    }
    for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
      for (const routeName of leaveRouteNames) expect(listRouteNames([otherRole])).not.toContain(routeName)
    }
  })

  it('puts the Payroll group right after the Leave group, for admin and hr only', () => {
    const templatesIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === REVIEW_TEMPLATES_ROUTE_NAME)
    const payrollItem = NAV_ITEMS[templatesIndex + 11]
    expect(payrollItem.routeName).toBe(PAYROLL_RUNS_ROUTE_NAME)
    expect(payrollItem.group).toBe('Payroll')
    expect(NAV_ITEMS[templatesIndex + 15].routeName).toBe(STATUTORY_TABLES_ROUTE_NAME)
    expect(NAV_ITEMS[templatesIndex + 15].group).toBe('Payroll')
    expect(NAV_ITEMS[templatesIndex + 16].routeName).toBe(PAY_SCHEDULES_ROUTE_NAME)
    expect(NAV_ITEMS[templatesIndex + 16].group).toBe('Payroll')
    expect(NAV_ITEMS[templatesIndex + 17].routeName).toBe(PAY_ITEM_TYPES_ROUTE_NAME)
    expect(NAV_ITEMS[templatesIndex + 17].group).toBe('Payroll')
    expect(NAV_ITEMS[templatesIndex + 18].routeName).toBe(REMITTANCE_DUE_ROUTE_NAME)
    expect(NAV_ITEMS[templatesIndex + 18].group).toBe('Payroll')
    expect(NAV_ITEMS[templatesIndex + 19].routeName).toBe(ATTENDANCE_TODAY_ROUTE_NAME)
    const payrollRouteNames = [PAYROLL_RUNS_ROUTE_NAME, STATUTORY_TABLES_ROUTE_NAME, PAY_SCHEDULES_ROUTE_NAME, PAY_ITEM_TYPES_ROUTE_NAME]
    for (const payrollRole of ['admin', 'hr']) {
      for (const routeName of payrollRouteNames) expect(listRouteNames([payrollRole])).toContain(routeName)
    }
    for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) {
      for (const routeName of payrollRouteNames) expect(listRouteNames([otherRole])).not.toContain(routeName)
    }
  })

  it('13th month, Annualization and Final pay sit right after Payroll runs, for admin and hr only', () => {
    const runsIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === PAYROLL_RUNS_ROUTE_NAME)
    const yearEndItems = NAV_ITEMS.slice(runsIndex + 1, runsIndex + 4)
    expect(yearEndItems.map((navItem) => navItem.routeName)).toEqual([THIRTEENTH_MONTH_ROUTE_NAME, ANNUALIZATION_ROUTE_NAME, FINAL_PAYS_ROUTE_NAME])
    expect(yearEndItems.map((navItem) => navItem.label)).toEqual(['13th month', 'Annualization', 'Final pay'])
    expect(yearEndItems.every((navItem) => navItem.group === 'Payroll')).toBe(true)
    for (const routeName of yearEndItems.map((navItem) => navItem.routeName)) {
      for (const payrollRole of ['admin', 'hr']) expect(listRouteNames([payrollRole])).toContain(routeName)
      for (const otherRole of ['registrar', 'cashier', 'accountant', 'teacher']) expect(listRouteNames([otherRole])).not.toContain(routeName)
    }
  })

  it('puts the Accounting block after Payment holds', () => {
    const periodsIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === ACCOUNTING_PERIODS_ROUTE_NAME)
    const accountingItems = NAV_ITEMS.slice(periodsIndex - 16, periodsIndex + 1)
    expect(accountingItems.map((navItem) => navItem.routeName)).toEqual([
      CHART_OF_ACCOUNTS_ROUTE_NAME,
      JOURNAL_ENTRIES_ROUTE_NAME,
      GENERAL_LEDGER_ROUTE_NAME,
      CLOSEOUTS_ROUTE_NAME,
      BANK_DEPOSITS_ROUTE_NAME,
      GOVERNMENT_CLAIMS_ROUTE_NAME,
      PAYEES_ROUTE_NAME,
      DISBURSEMENT_VOUCHERS_ROUTE_NAME,
      POSTING_SETTINGS_ROUTE_NAME,
      TRIAL_BALANCE_ROUTE_NAME,
      INCOME_STATEMENT_ROUTE_NAME,
      BALANCE_SHEET_ROUTE_NAME,
      AR_AGING_ROUTE_NAME,
      GOVERNMENT_RECEIVABLES_ROUTE_NAME,
      CHECK_REGISTER_ROUTE_NAME,
      REMITTANCE_DUE_ROUTE_NAME,
      ACCOUNTING_PERIODS_ROUTE_NAME,
    ])
    expect(accountingItems.every((navItem) => navItem.group === 'Accounting')).toBe(true)
    expect(NAV_ITEMS[periodsIndex - 17].routeName).toBe(PAYMENT_HOLDS_ROUTE_NAME)
  })

  it('ends with the Government reports group after Periods', () => {
    const governmentItems = NAV_ITEMS.slice(-8)
    expect(governmentItems.map((navItem) => navItem.routeName)).toEqual(GOVERNMENT_REPORT_NAV_NAMES)
    expect(governmentItems.every((navItem) => navItem.group === 'Government reports')).toBe(true)
  })

  it('shows BIR 2316 to admin and hr only and Employer profile to admin only', () => {
    expect(listRouteNames(['accountant'])).not.toContain(BIR_2316_ROUTE_NAME)
    expect(listRouteNames(['accountant'])).not.toContain(EMPLOYER_PROFILE_ROUTE_NAME)
    expect(listRouteNames(['hr'])).toContain(BIR_2316_ROUTE_NAME)
    expect(listRouteNames(['hr'])).not.toContain(EMPLOYER_PROFILE_ROUTE_NAME)
    expect(listRouteNames(['admin'])).toContain(BIR_2316_ROUTE_NAME)
    expect(listRouteNames(['admin'])).toContain(EMPLOYER_PROFILE_ROUTE_NAME)
    for (const otherRole of ['registrar', 'cashier', 'teacher']) {
      for (const routeName of GOVERNMENT_REPORT_NAV_NAMES) expect(listRouteNames([otherRole])).not.toContain(routeName)
    }
  })

  it('shows Journal entries and General ledger to admin and accountant only', () => {
    for (const routeName of [JOURNAL_ENTRIES_ROUTE_NAME, GENERAL_LEDGER_ROUTE_NAME, CHART_OF_ACCOUNTS_ROUTE_NAME]) {
      expect(listRouteNames(['admin'])).toContain(routeName)
      expect(listRouteNames(['accountant'])).toContain(routeName)
      expect(listRouteNames(['registrar'])).not.toContain(routeName)
      expect(listRouteNames(['cashier'])).not.toContain(routeName)
      expect(listRouteNames(['teacher'])).not.toContain(routeName)
    }
  })

  it('shows Posting settings to admin and accountant only', () => {
    expect(listRouteNames(['admin'])).toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['accountant'])).toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['registrar'])).not.toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['cashier'])).not.toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['teacher'])).not.toContain(POSTING_SETTINGS_ROUTE_NAME)
    expect(listRouteNames(['registrar', 'teacher'])).not.toContain(POSTING_SETTINGS_ROUTE_NAME)
  })

  it('shows Government claims and Government receivables to admin and accountant only', () => {
    for (const routeName of [GOVERNMENT_CLAIMS_ROUTE_NAME, GOVERNMENT_RECEIVABLES_ROUTE_NAME]) {
      expect(listRouteNames(['admin'])).toContain(routeName)
      expect(listRouteNames(['accountant'])).toContain(routeName)
      expect(listRouteNames(['registrar'])).not.toContain(routeName)
      expect(listRouteNames(['cashier'])).not.toContain(routeName)
      expect(listRouteNames(['teacher'])).not.toContain(routeName)
      expect(listRouteNames(['registrar', 'cashier'])).not.toContain(routeName)
    }
  })

  it('shows Payees, Disbursements and Check register to admin and accountant only', () => {
    for (const routeName of [PAYEES_ROUTE_NAME, DISBURSEMENT_VOUCHERS_ROUTE_NAME, CHECK_REGISTER_ROUTE_NAME]) {
      expect(listRouteNames(['admin'])).toContain(routeName)
      expect(listRouteNames(['accountant'])).toContain(routeName)
      expect(listRouteNames(['registrar'])).not.toContain(routeName)
      expect(listRouteNames(['cashier'])).not.toContain(routeName)
      expect(listRouteNames(['teacher'])).not.toContain(routeName)
      expect(listRouteNames(['registrar', 'cashier'])).not.toContain(routeName)
    }
  })

  it('shows Remittance due once, under Accounting for admin and accountant and under Payroll for hr', () => {
    expect(listVisibleNavItems(NAV_ITEMS, ['accountant', 'hr']).filter((navItem) => navItem.routeName === REMITTANCE_DUE_ROUTE_NAME)).toHaveLength(1)
    expect(listVisibleNavItems(NAV_ITEMS, ['hr']).filter((navItem) => navItem.routeName === REMITTANCE_DUE_ROUTE_NAME)).toHaveLength(1)
    expect(findNavGroupLabel(REMITTANCE_DUE_ROUTE_NAME, ['hr'])).toBe('Payroll')
    expect(findNavGroupLabel(REMITTANCE_DUE_ROUTE_NAME, ['accountant'])).toBe('Accounting')
    expect(findNavGroupLabel(REMITTANCE_DUE_ROUTE_NAME, ['admin'])).toBe('Accounting')
    for (const otherRole of ['registrar', 'cashier', 'teacher']) {
      expect(listRouteNames([otherRole])).not.toContain(REMITTANCE_DUE_ROUTE_NAME)
    }
  })

  it('shows Periods to admin and accountant only', () => {
    expect(listRouteNames(['admin'])).toContain(ACCOUNTING_PERIODS_ROUTE_NAME)
    expect(listRouteNames(['accountant'])).toContain(ACCOUNTING_PERIODS_ROUTE_NAME)
    for (const otherRole of ['registrar', 'cashier', 'teacher']) {
      expect(listRouteNames([otherRole])).not.toContain(ACCOUNTING_PERIODS_ROUTE_NAME)
    }
  })

  it('shows the four report items to admin and accountant only', () => {
    for (const routeName of REPORT_ROUTE_NAMES) {
      expect(listRouteNames(['admin'])).toContain(routeName)
      expect(listRouteNames(['accountant'])).toContain(routeName)
      expect(listRouteNames(['registrar'])).not.toContain(routeName)
      expect(listRouteNames(['cashier'])).not.toContain(routeName)
      expect(listRouteNames(['teacher'])).not.toContain(routeName)
      expect(listRouteNames(['registrar', 'teacher'])).not.toContain(routeName)
    }
  })

  it('shows an accountant-only user Billing reads and the Accounting group', () => {
    const visibleItems = listVisibleNavItems(NAV_ITEMS, ['accountant'])
    expect(visibleItems.map((navItem) => navItem.routeName)).toEqual([
      DASHBOARD_ROUTE_NAME,
      ...ME_NAV_NAMES,
      ASSESSMENTS_ROUTE_NAME,
      PAYMENTS_ROUTE_NAME,
      CHART_OF_ACCOUNTS_ROUTE_NAME,
      JOURNAL_ENTRIES_ROUTE_NAME,
      GENERAL_LEDGER_ROUTE_NAME,
      CLOSEOUTS_ROUTE_NAME,
      BANK_DEPOSITS_ROUTE_NAME,
      GOVERNMENT_CLAIMS_ROUTE_NAME,
      PAYEES_ROUTE_NAME,
      DISBURSEMENT_VOUCHERS_ROUTE_NAME,
      POSTING_SETTINGS_ROUTE_NAME,
      TRIAL_BALANCE_ROUTE_NAME,
      INCOME_STATEMENT_ROUTE_NAME,
      BALANCE_SHEET_ROUTE_NAME,
      AR_AGING_ROUTE_NAME,
      GOVERNMENT_RECEIVABLES_ROUTE_NAME,
      CHECK_REGISTER_ROUTE_NAME,
      REMITTANCE_DUE_ROUTE_NAME,
      ACCOUNTING_PERIODS_ROUTE_NAME,
      ...ACCOUNTANT_GOVERNMENT_NAMES,
    ])
    expect(buildNavRows(visibleItems).map((navRow) => navRow.key)).toEqual([
      'Dashboard',
      'heading-Me',
      ...ME_NAV_NAMES,
      'heading-Billing',
      'Assessments',
      'Payments',
      'heading-Accounting',
      'ChartOfAccounts',
      'JournalEntries',
      'GeneralLedger',
      'Closeouts',
      'BankDeposits',
      'GovernmentClaims',
      'Payees',
      'DisbursementVouchers',
      'PostingSettings',
      'TrialBalance',
      'IncomeStatement',
      'BalanceSheet',
      'ArAging',
      'GovernmentReceivables',
      'CheckRegister',
      'RemittanceDue',
      'AccountingPeriods',
      'heading-Government reports',
      'SssContributionList',
      'PhilhealthRemittance',
      'PagibigContributions',
      'LoanRemittance',
      'Bir1601c',
      'Alphalist',
    ])
  })

  it('puts Day-end right after Payments in Billing, for admin and cashier only', () => {
    const paymentsIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === PAYMENTS_ROUTE_NAME)
    const dayEndItem = NAV_ITEMS[paymentsIndex + 1]
    expect(dayEndItem.routeName).toBe(DAY_END_ROUTE_NAME)
    expect(dayEndItem.group).toBe('Billing')
    expect(listRouteNames(['admin'])).toContain(DAY_END_ROUTE_NAME)
    expect(listRouteNames(['cashier'])).toContain(DAY_END_ROUTE_NAME)
    for (const otherRole of ['accountant', 'registrar', 'teacher']) {
      expect(listRouteNames([otherRole])).not.toContain(DAY_END_ROUTE_NAME)
    }
  })

  it('shows the Attendance group (Today, Records) to admin and registrar only', () => {
    const todayIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === ATTENDANCE_TODAY_ROUTE_NAME)
    expect(NAV_ITEMS[todayIndex].group).toBe('Attendance')
    expect(NAV_ITEMS[todayIndex + 1].routeName).toBe(ATTENDANCE_RECORDS_ROUTE_NAME)
    expect(NAV_ITEMS[todayIndex + 1].group).toBe('Attendance')
    for (const allowedRole of ['admin', 'registrar']) {
      expect(listRouteNames([allowedRole])).toEqual(
        expect.arrayContaining([ATTENDANCE_TODAY_ROUTE_NAME, ATTENDANCE_RECORDS_ROUTE_NAME]),
      )
    }
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      const visibleNames = listRouteNames([otherRole])
      expect(visibleNames).not.toContain(ATTENDANCE_TODAY_ROUTE_NAME)
      expect(visibleNames).not.toContain(ATTENDANCE_RECORDS_ROUTE_NAME)
    }
  })

  it('puts Missing requirements then Requirement types right after Enrollment in People, for admin and registrar only', () => {
    const enrollmentIndex = NAV_ITEMS.findIndex((navItem) => navItem.routeName === ENROLLMENT_ROUTE_NAME)
    expect(NAV_ITEMS[enrollmentIndex + 1].routeName).toBe(MISSING_REQUIREMENTS_ROUTE_NAME)
    expect(NAV_ITEMS[enrollmentIndex + 2].routeName).toBe(REQUIREMENT_TYPES_ROUTE_NAME)
    expect(NAV_ITEMS[enrollmentIndex + 1].group).toBe('People')
    expect(NAV_ITEMS[enrollmentIndex + 2].group).toBe('People')
    for (const allowedRole of ['admin', 'registrar']) {
      expect(listRouteNames([allowedRole])).toEqual(
        expect.arrayContaining([MISSING_REQUIREMENTS_ROUTE_NAME, REQUIREMENT_TYPES_ROUTE_NAME]),
      )
    }
    for (const otherRole of ['cashier', 'teacher', 'accountant']) {
      const visibleNames = listRouteNames([otherRole])
      expect(visibleNames).not.toContain(MISSING_REQUIREMENTS_ROUTE_NAME)
      expect(visibleNames).not.toContain(REQUIREMENT_TYPES_ROUTE_NAME)
    }
  })
})
