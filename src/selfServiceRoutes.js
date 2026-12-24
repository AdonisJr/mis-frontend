import {
  APPROVALS_ROUTE_NAME,
  MY_DOCUMENTS_ROUTE_NAME,
  MY_LEAVE_ROUTE_NAME,
  MY_NOTIFICATIONS_ROUTE_NAME,
  MY_PAYSLIPS_ROUTE_NAME,
  MY_PROFILE_ROUTE_NAME,
  MY_TIME_ROUTE_NAME,
} from '@/routeNames.js'
import { ROUTE_ROLES } from '@/routeRoles.js'

// router.js would pass the 500-line cap, so the self-service records live here (spread into the MainPanelLayout children)
export const SELF_SERVICE_ROUTES = [
  {
    path: 'me/profile',
    name: MY_PROFILE_ROUTE_NAME,
    component: () => import('@/views/MyProfileView.vue'),
    meta: { roles: ROUTE_ROLES[MY_PROFILE_ROUTE_NAME], title: 'My profile' },
  },
  {
    path: 'me/payslips',
    name: MY_PAYSLIPS_ROUTE_NAME,
    component: () => import('@/views/MyPayslipsView.vue'),
    meta: { roles: ROUTE_ROLES[MY_PAYSLIPS_ROUTE_NAME], title: 'My payslips' },
  },
  {
    path: 'me/leave',
    name: MY_LEAVE_ROUTE_NAME,
    component: () => import('@/views/MyLeaveView.vue'),
    meta: { roles: ROUTE_ROLES[MY_LEAVE_ROUTE_NAME], title: 'My leave' },
  },
  {
    path: 'me/time',
    name: MY_TIME_ROUTE_NAME,
    component: () => import('@/views/MyTimeView.vue'),
    meta: { roles: ROUTE_ROLES[MY_TIME_ROUTE_NAME], title: 'My time' },
  },
  {
    path: 'me/documents',
    name: MY_DOCUMENTS_ROUTE_NAME,
    component: () => import('@/views/MyDocumentsView.vue'),
    meta: { roles: ROUTE_ROLES[MY_DOCUMENTS_ROUTE_NAME], title: 'My documents' },
  },
  {
    path: 'me/notifications',
    name: MY_NOTIFICATIONS_ROUTE_NAME,
    component: () => import('@/views/MyNotificationsView.vue'),
    meta: { roles: ROUTE_ROLES[MY_NOTIFICATIONS_ROUTE_NAME], title: 'Notifications' },
  },
  {
    path: 'me/approvals',
    name: APPROVALS_ROUTE_NAME,
    component: () => import('@/views/ApprovalsView.vue'),
    meta: { roles: ROUTE_ROLES[APPROVALS_ROUTE_NAME], title: 'Approvals' },
  },
]
