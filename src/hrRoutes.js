import {
  EMPLOYEES_ROUTE_NAME,
  EMPLOYEE_DETAIL_ROUTE_NAME,
  DEPARTMENTS_ROUTE_NAME,
  POSITIONS_ROUTE_NAME,
  HR_DOCUMENT_TYPES_ROUTE_NAME,
  EXPIRING_CONTRACTS_ROUTE_NAME,
  DTR_ROUTE_NAME,
  TIME_CORRECTIONS_ROUTE_NAME,
  OVERTIME_REQUESTS_ROUTE_NAME,
  WORK_SCHEDULES_ROUTE_NAME,
  HOLIDAYS_ROUTE_NAME,
  TIMEKEEPING_SUMMARY_ROUTE_NAME,
  STATUTORY_TABLES_ROUTE_NAME,
  STATUTORY_TABLE_VERSION_ROUTE_NAME,
  PAY_SCHEDULES_ROUTE_NAME,
  PAY_ITEM_TYPES_ROUTE_NAME,
} from '@/routeNames.js'
import { ROUTE_ROLES } from '@/routeRoles.js'

// router.js passed the 550-line cap, so the HR, Timekeeping and Payroll records live here (spread into the MainPanelLayout children)
export const HR_ROUTES = [
  {
    path: 'employees',
    name: EMPLOYEES_ROUTE_NAME,
    component: () => import('@/views/HrEmployeesView.vue'),
    meta: { roles: ROUTE_ROLES[EMPLOYEES_ROUTE_NAME], title: 'Employees' },
  },
  {
    path: 'employees/:employeeId(\\d+)',
    name: EMPLOYEE_DETAIL_ROUTE_NAME,
    component: () => import('@/views/HrEmployeeDetailView.vue'),
    meta: { roles: ROUTE_ROLES[EMPLOYEE_DETAIL_ROUTE_NAME], title: 'Employee' },
  },
  {
    path: 'hr/departments',
    name: DEPARTMENTS_ROUTE_NAME,
    component: () => import('@/views/DepartmentsView.vue'),
    meta: { roles: ROUTE_ROLES[DEPARTMENTS_ROUTE_NAME], title: 'Departments' },
  },
  {
    path: 'hr/positions',
    name: POSITIONS_ROUTE_NAME,
    component: () => import('@/views/PositionsView.vue'),
    meta: { roles: ROUTE_ROLES[POSITIONS_ROUTE_NAME], title: 'Positions' },
  },
  {
    path: 'hr/document-types',
    name: HR_DOCUMENT_TYPES_ROUTE_NAME,
    component: () => import('@/views/HrDocumentTypesView.vue'),
    meta: { roles: ROUTE_ROLES[HR_DOCUMENT_TYPES_ROUTE_NAME], title: 'Document types' },
  },
  {
    path: 'hr/expiring-contracts',
    name: EXPIRING_CONTRACTS_ROUTE_NAME,
    component: () => import('@/views/ExpiringContractsView.vue'),
    meta: { roles: ROUTE_ROLES[EXPIRING_CONTRACTS_ROUTE_NAME], title: 'Expiring contracts' },
  },
  {
    path: 'timekeeping/dtr',
    name: DTR_ROUTE_NAME,
    component: () => import('@/views/DtrView.vue'),
    meta: { roles: ROUTE_ROLES[DTR_ROUTE_NAME], title: 'DTR' },
  },
  {
    path: 'timekeeping/corrections',
    name: TIME_CORRECTIONS_ROUTE_NAME,
    component: () => import('@/views/TimeCorrectionsView.vue'),
    meta: { roles: ROUTE_ROLES[TIME_CORRECTIONS_ROUTE_NAME], title: 'Corrections' },
  },
  {
    path: 'timekeeping/overtime-requests',
    name: OVERTIME_REQUESTS_ROUTE_NAME,
    component: () => import('@/views/OvertimeRequestsView.vue'),
    meta: { roles: ROUTE_ROLES[OVERTIME_REQUESTS_ROUTE_NAME], title: 'Overtime requests' },
  },
  {
    path: 'timekeeping/work-schedules',
    name: WORK_SCHEDULES_ROUTE_NAME,
    component: () => import('@/views/WorkSchedulesView.vue'),
    meta: { roles: ROUTE_ROLES[WORK_SCHEDULES_ROUTE_NAME], title: 'Work schedules' },
  },
  {
    path: 'timekeeping/holidays',
    name: HOLIDAYS_ROUTE_NAME,
    component: () => import('@/views/HolidaysView.vue'),
    meta: { roles: ROUTE_ROLES[HOLIDAYS_ROUTE_NAME], title: 'Holidays' },
  },
  {
    path: 'timekeeping/period-summary',
    name: TIMEKEEPING_SUMMARY_ROUTE_NAME,
    component: () => import('@/views/TimekeepingSummaryView.vue'),
    meta: { roles: ROUTE_ROLES[TIMEKEEPING_SUMMARY_ROUTE_NAME], title: 'Period summary', isPrintable: true },
  },
  {
    path: 'payroll/statutory-tables',
    name: STATUTORY_TABLES_ROUTE_NAME,
    component: () => import('@/views/StatutoryTablesView.vue'),
    meta: { roles: ROUTE_ROLES[STATUTORY_TABLES_ROUTE_NAME], title: 'Statutory tables' },
  },
  {
    path: 'payroll/statutory-tables/:versionId(\\d+)',
    name: STATUTORY_TABLE_VERSION_ROUTE_NAME,
    component: () => import('@/views/StatutoryTableVersionView.vue'),
    meta: { roles: ROUTE_ROLES[STATUTORY_TABLE_VERSION_ROUTE_NAME], title: 'Statutory table version' },
  },
  {
    path: 'payroll/pay-schedules',
    name: PAY_SCHEDULES_ROUTE_NAME,
    component: () => import('@/views/PaySchedulesView.vue'),
    meta: { roles: ROUTE_ROLES[PAY_SCHEDULES_ROUTE_NAME], title: 'Pay schedules' },
  },
  {
    path: 'payroll/pay-item-types',
    name: PAY_ITEM_TYPES_ROUTE_NAME,
    component: () => import('@/views/PayItemTypesView.vue'),
    meta: { roles: ROUTE_ROLES[PAY_ITEM_TYPES_ROUTE_NAME], title: 'Pay item types' },
  },
]
