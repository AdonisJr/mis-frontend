import {
  BadgePercent,
  Banknote,
  BookOpen,
  BookCheck,
  BookText,
  BriefcaseBusiness,
  Building2,
  CalendarCheck,
  CalendarCheck2,
  CalendarClock,
  CalendarCog,
  CalendarDays,
  CalendarFold,
  CalendarOff,
  CalendarRange,
  CalendarX,
  Calculator,
  ClipboardCheck,
  ClipboardList,
  FileCheck,
  FilePen,
  FileSpreadsheet,
  FileWarning,
  FileOutput,
  ClipboardPen,
  Clock,
  Contact,
  DoorOpen,
  FolderOpen,
  GraduationCap,
  HandCoins,
  Hourglass,
  IdCard,
  Landmark,
  LayoutDashboard,
  LayoutGrid,
  LibraryBig,
  ListChecks,
  ListTodo,
  NotebookPen,
  ListTree,
  Network,
  PartyPopper,
  Percent,
  PiggyBank,
  ReceiptText,
  Presentation,
  Receipt,
  Scale,
  ScrollText,
  Send,
  SquareSigma,
  Settings2,
  Sigma,
  ShieldAlert,
  Coins,
  Gift,
  Tags,
  Timer,
  TreePalm,
  TrendingUp,
  UsersRound,
  UserX,
  Users,
  Wallet,
} from '@lucide/vue'
import {
  ASSESSMENTS_ROUTE_NAME,
  ATTENDANCE_RECORDS_ROUTE_NAME,
  ATTENDANCE_TODAY_ROUTE_NAME,
  BANK_DEPOSITS_ROUTE_NAME,
  GOVERNMENT_CLAIMS_ROUTE_NAME,
  GOVERNMENT_RECEIVABLES_ROUTE_NAME,
  PAYEES_ROUTE_NAME,
  DISBURSEMENT_VOUCHERS_ROUTE_NAME,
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
  ACCOUNTING_PERIODS_ROUTE_NAME,
  CHECK_REGISTER_ROUTE_NAME,
  CHART_OF_ACCOUNTS_ROUTE_NAME,
  CLASS_SCHEDULES_ROUTE_NAME,
  CLOSEOUTS_ROUTE_NAME,
  CURRICULUM_ROUTE_NAME,
  DASHBOARD_ROUTE_NAME,
  DAY_END_ROUTE_NAME,
  DISCOUNT_TYPES_ROUTE_NAME,
  DEPARTMENTS_ROUTE_NAME,
  EMPLOYEES_ROUTE_NAME,
  EXPIRING_CONTRACTS_ROUTE_NAME,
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
  ENROLLMENT_ROUTE_NAME,
  MISSING_REQUIREMENTS_ROUTE_NAME,
  REQUIREMENT_TYPES_ROUTE_NAME,
  FEE_SCHEDULES_ROUTE_NAME,
  GENERAL_LEDGER_ROUTE_NAME,
  JOURNAL_ENTRIES_ROUTE_NAME,
  MY_CLASSES_ROUTE_NAME,
  PAYMENTS_ROUTE_NAME,
  PAYMENT_HOLDS_ROUTE_NAME,
  PAYMENT_PLANS_ROUTE_NAME,
  POSTING_SETTINGS_ROUTE_NAME,
  TRIAL_BALANCE_ROUTE_NAME,
  INCOME_STATEMENT_ROUTE_NAME,
  BALANCE_SHEET_ROUTE_NAME,
  AR_AGING_ROUTE_NAME,
  PROGRAMS_ROUTE_NAME,
  PARENTS_ROUTE_NAME,
  RFID_CARDS_ROUTE_NAME,
  ROOMS_ROUTE_NAME,
  SCHOOL_YEARS_ROUTE_NAME,
  SECTIONS_ROUTE_NAME,
  STUDENTS_ROUTE_NAME,
  STUDENT_DISCOUNTS_ROUTE_NAME,
  REMITTANCE_DUE_ROUTE_NAME,
  SUBJECTS_ROUTE_NAME,
} from '@/routeNames.js'
import { REMITTANCE_ACCOUNTING_NAV_ROLES, REMITTANCE_PAYROLL_NAV_ROLES, ROUTE_ROLES } from '@/routeRoles.js'
import { hasAnyAllowedRole } from '@/utils/roleAccess.js'

const PEOPLE_GROUP = 'People'
const HR_GROUP = 'HR'
const TIMEKEEPING_GROUP = 'Timekeeping'
const LEAVE_GROUP = 'Leave'
const PAYROLL_GROUP = 'Payroll'
const ATTENDANCE_GROUP = 'Attendance'
const SETUP_GROUP = 'Setup'
const ACADEMICS_GROUP = 'Academics'
const BILLING_GROUP = 'Billing'
const ACCOUNTING_GROUP = 'Accounting'

export const NAV_ROW_HEADING = 'heading'
export const NAV_ROW_ITEM = 'item'

export const NAV_ITEMS = [
  { label: 'Dashboard', group: null, icon: LayoutDashboard, routeName: DASHBOARD_ROUTE_NAME, roles: ROUTE_ROLES[DASHBOARD_ROUTE_NAME] },
  { label: 'Students', group: PEOPLE_GROUP, icon: GraduationCap, routeName: STUDENTS_ROUTE_NAME, roles: ROUTE_ROLES[STUDENTS_ROUTE_NAME] },
  { label: 'Enrollment', group: PEOPLE_GROUP, icon: ClipboardPen, routeName: ENROLLMENT_ROUTE_NAME, roles: ROUTE_ROLES[ENROLLMENT_ROUTE_NAME] },
  { label: 'Missing requirements', group: PEOPLE_GROUP, icon: FileWarning, routeName: MISSING_REQUIREMENTS_ROUTE_NAME, roles: ROUTE_ROLES[MISSING_REQUIREMENTS_ROUTE_NAME] },
  { label: 'Requirement types', group: PEOPLE_GROUP, icon: ListChecks, routeName: REQUIREMENT_TYPES_ROUTE_NAME, roles: ROUTE_ROLES[REQUIREMENT_TYPES_ROUTE_NAME] },
  { label: 'User accounts', group: PEOPLE_GROUP, icon: Users, routeName: USER_ACCOUNTS_ROUTE_NAME, roles: ROUTE_ROLES[USER_ACCOUNTS_ROUTE_NAME] },
  { label: 'RFID Cards', group: PEOPLE_GROUP, icon: IdCard, routeName: RFID_CARDS_ROUTE_NAME, roles: ROUTE_ROLES[RFID_CARDS_ROUTE_NAME] },
  { label: 'Parents', group: PEOPLE_GROUP, icon: UsersRound, routeName: PARENTS_ROUTE_NAME, roles: ROUTE_ROLES[PARENTS_ROUTE_NAME] },
  { label: 'Employees', group: HR_GROUP, icon: BriefcaseBusiness, routeName: EMPLOYEES_ROUTE_NAME, roles: ROUTE_ROLES[EMPLOYEES_ROUTE_NAME] },
  { label: 'Departments', group: HR_GROUP, icon: Building2, routeName: DEPARTMENTS_ROUTE_NAME, roles: ROUTE_ROLES[DEPARTMENTS_ROUTE_NAME] },
  { label: 'Positions', group: HR_GROUP, icon: Network, routeName: POSITIONS_ROUTE_NAME, roles: ROUTE_ROLES[POSITIONS_ROUTE_NAME] },
  { label: 'Document types', group: HR_GROUP, icon: FolderOpen, routeName: HR_DOCUMENT_TYPES_ROUTE_NAME, roles: ROUTE_ROLES[HR_DOCUMENT_TYPES_ROUTE_NAME] },
  { label: 'Expiring contracts', group: HR_GROUP, icon: CalendarX, routeName: EXPIRING_CONTRACTS_ROUTE_NAME, roles: ROUTE_ROLES[EXPIRING_CONTRACTS_ROUTE_NAME] },
  { label: 'DTR', group: TIMEKEEPING_GROUP, icon: Clock, routeName: DTR_ROUTE_NAME, roles: ROUTE_ROLES[DTR_ROUTE_NAME] },
  { label: 'Corrections', group: TIMEKEEPING_GROUP, icon: FilePen, routeName: TIME_CORRECTIONS_ROUTE_NAME, roles: ROUTE_ROLES[TIME_CORRECTIONS_ROUTE_NAME] },
  { label: 'Overtime requests', group: TIMEKEEPING_GROUP, icon: Timer, routeName: OVERTIME_REQUESTS_ROUTE_NAME, roles: ROUTE_ROLES[OVERTIME_REQUESTS_ROUTE_NAME] },
  { label: 'Work schedules', group: TIMEKEEPING_GROUP, icon: CalendarFold, routeName: WORK_SCHEDULES_ROUTE_NAME, roles: ROUTE_ROLES[WORK_SCHEDULES_ROUTE_NAME] },
  { label: 'Holidays', group: TIMEKEEPING_GROUP, icon: PartyPopper, routeName: HOLIDAYS_ROUTE_NAME, roles: ROUTE_ROLES[HOLIDAYS_ROUTE_NAME] },
  { label: 'Period summary', group: TIMEKEEPING_GROUP, icon: FileSpreadsheet, routeName: TIMEKEEPING_SUMMARY_ROUTE_NAME, roles: ROUTE_ROLES[TIMEKEEPING_SUMMARY_ROUTE_NAME] },
  { label: 'Requests', group: LEAVE_GROUP, icon: TreePalm, routeName: LEAVE_REQUESTS_ROUTE_NAME, roles: ROUTE_ROLES[LEAVE_REQUESTS_ROUTE_NAME] },
  { label: 'Balances', group: LEAVE_GROUP, icon: Sigma, routeName: LEAVE_BALANCES_ROUTE_NAME, roles: ROUTE_ROLES[LEAVE_BALANCES_ROUTE_NAME] },
  { label: 'Leave types', group: LEAVE_GROUP, icon: ListTodo, routeName: LEAVE_TYPES_ROUTE_NAME, roles: ROUTE_ROLES[LEAVE_TYPES_ROUTE_NAME] },
  { label: 'Leave calendar', group: LEAVE_GROUP, icon: CalendarOff, routeName: LEAVE_CALENDAR_ROUTE_NAME, roles: ROUTE_ROLES[LEAVE_CALENDAR_ROUTE_NAME] },
  { label: 'Payroll runs', group: PAYROLL_GROUP, icon: Coins, routeName: PAYROLL_RUNS_ROUTE_NAME, roles: ROUTE_ROLES[PAYROLL_RUNS_ROUTE_NAME] },
  { label: '13th month', group: PAYROLL_GROUP, icon: Gift, routeName: THIRTEENTH_MONTH_ROUTE_NAME, roles: ROUTE_ROLES[THIRTEENTH_MONTH_ROUTE_NAME] },
  { label: 'Annualization', group: PAYROLL_GROUP, icon: SquareSigma, routeName: ANNUALIZATION_ROUTE_NAME, roles: ROUTE_ROLES[ANNUALIZATION_ROUTE_NAME] },
  { label: 'Final pay', group: PAYROLL_GROUP, icon: UserX, routeName: FINAL_PAYS_ROUTE_NAME, roles: ROUTE_ROLES[FINAL_PAYS_ROUTE_NAME] },
  { label: 'Statutory tables', group: PAYROLL_GROUP, icon: Percent, routeName: STATUTORY_TABLES_ROUTE_NAME, roles: ROUTE_ROLES[STATUTORY_TABLES_ROUTE_NAME] },
  { label: 'Pay schedules', group: PAYROLL_GROUP, icon: CalendarCog, routeName: PAY_SCHEDULES_ROUTE_NAME, roles: ROUTE_ROLES[PAY_SCHEDULES_ROUTE_NAME] },
  { label: 'Pay item types', group: PAYROLL_GROUP, icon: Tags, routeName: PAY_ITEM_TYPES_ROUTE_NAME, roles: ROUTE_ROLES[PAY_ITEM_TYPES_ROUTE_NAME] },
  { label: 'Remittance due', group: PAYROLL_GROUP, icon: Send, routeName: REMITTANCE_DUE_ROUTE_NAME, roles: REMITTANCE_PAYROLL_NAV_ROLES },
  { label: 'Today', group: ATTENDANCE_GROUP, icon: CalendarCheck, routeName: ATTENDANCE_TODAY_ROUTE_NAME, roles: ROUTE_ROLES[ATTENDANCE_TODAY_ROUTE_NAME] },
  { label: 'Records', group: ATTENDANCE_GROUP, icon: ClipboardList, routeName: ATTENDANCE_RECORDS_ROUTE_NAME, roles: ROUTE_ROLES[ATTENDANCE_RECORDS_ROUTE_NAME] },
  { label: 'School Years', group: SETUP_GROUP, icon: CalendarRange, routeName: SCHOOL_YEARS_ROUTE_NAME, roles: ROUTE_ROLES[SCHOOL_YEARS_ROUTE_NAME] },
  { label: 'Programs', group: SETUP_GROUP, icon: BookOpen, routeName: PROGRAMS_ROUTE_NAME, roles: ROUTE_ROLES[PROGRAMS_ROUTE_NAME] },
  { label: 'Sections', group: SETUP_GROUP, icon: LayoutGrid, routeName: SECTIONS_ROUTE_NAME, roles: ROUTE_ROLES[SECTIONS_ROUTE_NAME] },
  { label: 'Rooms', group: SETUP_GROUP, icon: DoorOpen, routeName: ROOMS_ROUTE_NAME, roles: ROUTE_ROLES[ROOMS_ROUTE_NAME] },
  { label: 'Subjects', group: ACADEMICS_GROUP, icon: BookText, routeName: SUBJECTS_ROUTE_NAME, roles: ROUTE_ROLES[SUBJECTS_ROUTE_NAME] },
  { label: 'Curriculum', group: ACADEMICS_GROUP, icon: LibraryBig, routeName: CURRICULUM_ROUTE_NAME, roles: ROUTE_ROLES[CURRICULUM_ROUTE_NAME] },
  { label: 'Class schedules', group: ACADEMICS_GROUP, icon: CalendarDays, routeName: CLASS_SCHEDULES_ROUTE_NAME, roles: ROUTE_ROLES[CLASS_SCHEDULES_ROUTE_NAME] },
  { label: 'My classes', group: ACADEMICS_GROUP, icon: Presentation, routeName: MY_CLASSES_ROUTE_NAME, roles: ROUTE_ROLES[MY_CLASSES_ROUTE_NAME] },
  { label: 'Fee schedules', group: BILLING_GROUP, icon: Wallet, routeName: FEE_SCHEDULES_ROUTE_NAME, roles: ROUTE_ROLES[FEE_SCHEDULES_ROUTE_NAME] },
  { label: 'Payment plans', group: BILLING_GROUP, icon: CalendarClock, routeName: PAYMENT_PLANS_ROUTE_NAME, roles: ROUTE_ROLES[PAYMENT_PLANS_ROUTE_NAME] },
  { label: 'Discount types', group: BILLING_GROUP, icon: BadgePercent, routeName: DISCOUNT_TYPES_ROUTE_NAME, roles: ROUTE_ROLES[DISCOUNT_TYPES_ROUTE_NAME] },
  { label: 'Student discounts', group: BILLING_GROUP, icon: HandCoins, routeName: STUDENT_DISCOUNTS_ROUTE_NAME, roles: ROUTE_ROLES[STUDENT_DISCOUNTS_ROUTE_NAME] },
  { label: 'Assessments', group: BILLING_GROUP, icon: Receipt, routeName: ASSESSMENTS_ROUTE_NAME, roles: ROUTE_ROLES[ASSESSMENTS_ROUTE_NAME] },
  { label: 'Payments', group: BILLING_GROUP, icon: Banknote, routeName: PAYMENTS_ROUTE_NAME, roles: ROUTE_ROLES[PAYMENTS_ROUTE_NAME] },
  { label: 'Day-end', group: BILLING_GROUP, icon: Calculator, routeName: DAY_END_ROUTE_NAME, roles: ROUTE_ROLES[DAY_END_ROUTE_NAME] },
  { label: 'Payment holds', group: BILLING_GROUP, icon: ShieldAlert, routeName: PAYMENT_HOLDS_ROUTE_NAME, roles: ROUTE_ROLES[PAYMENT_HOLDS_ROUTE_NAME] },
  { label: 'Chart of accounts', group: ACCOUNTING_GROUP, icon: ListTree, routeName: CHART_OF_ACCOUNTS_ROUTE_NAME, roles: ROUTE_ROLES[CHART_OF_ACCOUNTS_ROUTE_NAME] },
  { label: 'Journal entries', group: ACCOUNTING_GROUP, icon: NotebookPen, routeName: JOURNAL_ENTRIES_ROUTE_NAME, roles: ROUTE_ROLES[JOURNAL_ENTRIES_ROUTE_NAME] },
  { label: 'General ledger', group: ACCOUNTING_GROUP, icon: ScrollText, routeName: GENERAL_LEDGER_ROUTE_NAME, roles: ROUTE_ROLES[GENERAL_LEDGER_ROUTE_NAME] },
  { label: 'Closeouts', group: ACCOUNTING_GROUP, icon: ClipboardCheck, routeName: CLOSEOUTS_ROUTE_NAME, roles: ROUTE_ROLES[CLOSEOUTS_ROUTE_NAME] },
  { label: 'Deposits', group: ACCOUNTING_GROUP, icon: PiggyBank, routeName: BANK_DEPOSITS_ROUTE_NAME, roles: ROUTE_ROLES[BANK_DEPOSITS_ROUTE_NAME] },
  { label: 'Government claims', group: ACCOUNTING_GROUP, icon: FileCheck, routeName: GOVERNMENT_CLAIMS_ROUTE_NAME, roles: ROUTE_ROLES[GOVERNMENT_CLAIMS_ROUTE_NAME] },
  { label: 'Payees', group: ACCOUNTING_GROUP, icon: Contact, routeName: PAYEES_ROUTE_NAME, roles: ROUTE_ROLES[PAYEES_ROUTE_NAME] },
  { label: 'Disbursements', group: ACCOUNTING_GROUP, icon: FileOutput, routeName: DISBURSEMENT_VOUCHERS_ROUTE_NAME, roles: ROUTE_ROLES[DISBURSEMENT_VOUCHERS_ROUTE_NAME] },
  { label: 'Posting settings', group: ACCOUNTING_GROUP, icon: Settings2, routeName: POSTING_SETTINGS_ROUTE_NAME, roles: ROUTE_ROLES[POSTING_SETTINGS_ROUTE_NAME] },
  { label: 'Trial balance', group: ACCOUNTING_GROUP, icon: Scale, routeName: TRIAL_BALANCE_ROUTE_NAME, roles: ROUTE_ROLES[TRIAL_BALANCE_ROUTE_NAME] },
  { label: 'Income statement', group: ACCOUNTING_GROUP, icon: TrendingUp, routeName: INCOME_STATEMENT_ROUTE_NAME, roles: ROUTE_ROLES[INCOME_STATEMENT_ROUTE_NAME] },
  { label: 'Balance sheet', group: ACCOUNTING_GROUP, icon: Landmark, routeName: BALANCE_SHEET_ROUTE_NAME, roles: ROUTE_ROLES[BALANCE_SHEET_ROUTE_NAME] },
  { label: 'AR aging', group: ACCOUNTING_GROUP, icon: Hourglass, routeName: AR_AGING_ROUTE_NAME, roles: ROUTE_ROLES[AR_AGING_ROUTE_NAME] },
  { label: 'Government receivables', group: ACCOUNTING_GROUP, icon: ReceiptText, routeName: GOVERNMENT_RECEIVABLES_ROUTE_NAME, roles: ROUTE_ROLES[GOVERNMENT_RECEIVABLES_ROUTE_NAME] },
  { label: 'Check register', group: ACCOUNTING_GROUP, icon: BookCheck, routeName: CHECK_REGISTER_ROUTE_NAME, roles: ROUTE_ROLES[CHECK_REGISTER_ROUTE_NAME] },
  { label: 'Remittance due', group: ACCOUNTING_GROUP, icon: Send, routeName: REMITTANCE_DUE_ROUTE_NAME, roles: REMITTANCE_ACCOUNTING_NAV_ROLES },
  { label: 'Periods', group: ACCOUNTING_GROUP, icon: CalendarCheck2, routeName: ACCOUNTING_PERIODS_ROUTE_NAME, roles: ROUTE_ROLES[ACCOUNTING_PERIODS_ROUTE_NAME] },
]

// the same route can sit in two groups for different roles, so only the first visible item per route is kept
export function listVisibleNavItems(navItems, userRoles) {
  if (!Array.isArray(navItems)) return []
  const seenRouteNames = new Set()
  return navItems.filter((navItem) => {
    if (!hasAnyAllowedRole(userRoles, navItem.roles) || seenRouteNames.has(navItem.routeName)) return false
    seenRouteNames.add(navItem.routeName)
    return true
  })
}

export function buildNavRows(navItems) {
  if (!Array.isArray(navItems)) return []
  const navRows = []
  let previousGroup = null
  for (const navItem of navItems) {
    if (navItem.group && navItem.group !== previousGroup) {
      navRows.push({ kind: NAV_ROW_HEADING, key: `heading-${navItem.group}`, label: navItem.group })
    }
    previousGroup = navItem.group
    navRows.push({ kind: NAV_ROW_ITEM, key: navItem.routeName, item: navItem })
  }
  return navRows
}

export function findNavGroupLabel(routeName, userRoles) {
  return listVisibleNavItems(NAV_ITEMS, userRoles).find((navItem) => navItem.routeName === routeName)?.group ?? null
}
