import {
  ALPHALIST_ROUTE_NAME,
  BIR_1601C_ROUTE_NAME,
  BIR_2316_BATCH_ROUTE_NAME,
  BIR_2316_ROUTE_NAME,
  EMPLOYER_PROFILE_ROUTE_NAME,
  LOAN_REMITTANCE_ROUTE_NAME,
  PAGIBIG_CONTRIBUTIONS_ROUTE_NAME,
  PHILHEALTH_REMITTANCE_ROUTE_NAME,
  SSS_CONTRIBUTION_LIST_ROUTE_NAME,
} from '@/routeNames.js'
import { ROUTE_ROLES } from '@/routeRoles.js'

const loadMonthlyView = () => import('@/views/MonthlyGovernmentReportView.vue')

// router.js would pass the 500-line cap, so the government report records live here (spread into the MainPanelLayout children)
export const GOVERNMENT_REPORT_ROUTES = [
  {
    path: 'government-reports/sss',
    name: SSS_CONTRIBUTION_LIST_ROUTE_NAME,
    component: loadMonthlyView,
    props: { reportKey: 'sss' },
    meta: { roles: ROUTE_ROLES[SSS_CONTRIBUTION_LIST_ROUTE_NAME], title: 'SSS contribution list', isPrintable: true },
  },
  {
    path: 'government-reports/philhealth',
    name: PHILHEALTH_REMITTANCE_ROUTE_NAME,
    component: loadMonthlyView,
    props: { reportKey: 'philhealth' },
    meta: { roles: ROUTE_ROLES[PHILHEALTH_REMITTANCE_ROUTE_NAME], title: 'PhilHealth remittance', isPrintable: true },
  },
  {
    path: 'government-reports/pagibig',
    name: PAGIBIG_CONTRIBUTIONS_ROUTE_NAME,
    component: loadMonthlyView,
    props: { reportKey: 'pagibig' },
    meta: { roles: ROUTE_ROLES[PAGIBIG_CONTRIBUTIONS_ROUTE_NAME], title: 'Pag-IBIG MCRF', isPrintable: true },
  },
  {
    path: 'government-reports/loans',
    name: LOAN_REMITTANCE_ROUTE_NAME,
    component: loadMonthlyView,
    props: { reportKey: 'loans' },
    meta: { roles: ROUTE_ROLES[LOAN_REMITTANCE_ROUTE_NAME], title: 'Loan remittance', isPrintable: true },
  },
  {
    path: 'government-reports/bir-1601c',
    name: BIR_1601C_ROUTE_NAME,
    component: loadMonthlyView,
    props: { reportKey: 'bir_1601c' },
    meta: { roles: ROUTE_ROLES[BIR_1601C_ROUTE_NAME], title: 'BIR 1601-C worksheet', isPrintable: true },
  },
  {
    path: 'government-reports/bir-2316',
    name: BIR_2316_ROUTE_NAME,
    component: () => import('@/views/Bir2316View.vue'),
    meta: { roles: ROUTE_ROLES[BIR_2316_ROUTE_NAME], title: 'BIR 2316', isPrintable: true },
  },
  {
    path: 'government-reports/bir-2316/batch',
    name: BIR_2316_BATCH_ROUTE_NAME,
    component: () => import('@/views/Bir2316BatchView.vue'),
    meta: { roles: ROUTE_ROLES[BIR_2316_BATCH_ROUTE_NAME], title: 'BIR 2316 batch', isPrintable: true },
  },
  {
    path: 'government-reports/alphalist',
    name: ALPHALIST_ROUTE_NAME,
    component: () => import('@/views/AlphalistView.vue'),
    meta: { roles: ROUTE_ROLES[ALPHALIST_ROUTE_NAME], title: 'Alphalist', isPrintable: true },
  },
  {
    path: 'government-reports/employer-profile',
    name: EMPLOYER_PROFILE_ROUTE_NAME,
    component: () => import('@/views/EmployerProfileView.vue'),
    meta: { roles: ROUTE_ROLES[EMPLOYER_PROFILE_ROUTE_NAME], title: 'Employer profile' },
  },
]
