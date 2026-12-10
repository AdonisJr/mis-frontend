<script setup>
import { RefreshCw } from '@lucide/vue'
import { computed, onMounted, reactive, ref } from 'vue'
import DashboardAccountingGroup from '@/components/DashboardAccountingGroup.vue'
import DashboardAttendanceGroup from '@/components/DashboardAttendanceGroup.vue'
import DashboardCollectionsGroup from '@/components/DashboardCollectionsGroup.vue'
import DashboardEnrollmentGroup from '@/components/DashboardEnrollmentGroup.vue'
import DashboardGroupPanel from '@/components/DashboardGroupPanel.vue'
import DashboardGroupSkeleton from '@/components/DashboardGroupSkeleton.vue'
import DashboardWelcomeBanner from '@/components/DashboardWelcomeBanner.vue'
import {
  fetchDashboardAccounting,
  fetchDashboardAttendance,
  fetchDashboardCollections,
  fetchDashboardEnrollment,
} from '@/services/dashboardService.js'
import { useAuthStore } from '@/stores/authStore.js'
import { readAttendanceScopeLabel } from '@/utils/dashboardCards.js'
import { buildWelcomeGreeting, formatBannerDate, formatLastUpdatedLabel } from '@/utils/dashboardDisplay.js'
import {
  ACCOUNTING_GROUP_KEY,
  ATTENDANCE_GROUP_KEY,
  COLLECTIONS_GROUP_KEY,
  ENROLLMENT_GROUP_KEY,
  UNEXPECTED_RESPONSE_MESSAGE,
  findDashboardGroup,
  listVisibleDashboardGroups,
  readDashboardGroupErrorMessage,
  readDashboardGroupPayload,
  resolveDashboardGroupStatus,
} from '@/utils/dashboardGroups.js'

const REFRESH_LABEL = 'Refresh'
const REFRESH_ICON_SIZE = 16
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DASHBOARD_GROUP_LOADERS = Object.freeze({
  [ATTENDANCE_GROUP_KEY]: fetchDashboardAttendance,
  [ENROLLMENT_GROUP_KEY]: fetchDashboardEnrollment,
  [COLLECTIONS_GROUP_KEY]: fetchDashboardCollections,
  [ACCOUNTING_GROUP_KEY]: fetchDashboardAccounting,
})

const authStore = useAuthStore()

const bannerDate = new Date()
const welcomeGreeting = computed(() => buildWelcomeGreeting(authStore.user?.name ?? '', bannerDate))
const bannerDateLabel = formatBannerDate(bannerDate)

function createGroupState() {
  return { isLoading: false, errorMessage: '', payload: null }
}

const visibleGroupKeys = computed(() => listVisibleDashboardGroups(authStore.userRoles))
const groupStates = reactive(Object.fromEntries(visibleGroupKeys.value.map((groupKey) => [groupKey, createGroupState()])))
const groupRequestIds = {}
const lastUpdatedAt = ref(null)

const isAnyGroupLoading = computed(() => visibleGroupKeys.value.some((groupKey) => groupStates[groupKey].isLoading))
const lastUpdatedLabel = computed(() => formatLastUpdatedLabel(lastUpdatedAt.value))

function startGroupRequest(groupKey) {
  groupRequestIds[groupKey] = (groupRequestIds[groupKey] ?? 0) + 1
  groupStates[groupKey].isLoading = true
  groupStates[groupKey].errorMessage = ''
  return groupRequestIds[groupKey]
}

function applyGroupResponse(groupKey, responseBody) {
  const payload = readDashboardGroupPayload(groupKey, responseBody)
  groupStates[groupKey].payload = payload
  groupStates[groupKey].errorMessage = payload === null ? UNEXPECTED_RESPONSE_MESSAGE : ''
  return payload !== null
}

function applyGroupFailure(groupKey, error) {
  groupStates[groupKey].payload = null
  groupStates[groupKey].errorMessage = readDashboardGroupErrorMessage(error)
}

async function loadGroup(groupKey) {
  const requestId = startGroupRequest(groupKey)
  try {
    const responseBody = await DASHBOARD_GROUP_LOADERS[groupKey]()
    if (requestId !== groupRequestIds[groupKey]) return false
    return applyGroupResponse(groupKey, responseBody)
  } catch (error) {
    if (requestId === groupRequestIds[groupKey]) applyGroupFailure(groupKey, error)
    return false
  } finally {
    if (requestId === groupRequestIds[groupKey]) groupStates[groupKey].isLoading = false
  }
}

async function refreshVisibleGroups() {
  if (isAnyGroupLoading.value) return
  const loadOutcomes = await Promise.all(visibleGroupKeys.value.map(loadGroup))
  if (loadOutcomes.some(Boolean)) lastUpdatedAt.value = new Date()
}

async function retryGroup(groupKey) {
  const isLoaded = await loadGroup(groupKey)
  if (isLoaded) lastUpdatedAt.value = new Date()
}

function readGroupSubtitle(groupKey) {
  if (groupKey !== ATTENDANCE_GROUP_KEY) return ''
  return readAttendanceScopeLabel(groupStates[groupKey].payload)
}

onMounted(refreshVisibleGroups)
</script>

<template>
  <div class="space-y-4">
    <DashboardWelcomeBanner :greeting="welcomeGreeting" :date-label="bannerDateLabel" />
    <div class="flex flex-wrap items-center justify-end gap-3">
      <span class="text-xs text-ink-muted" aria-live="polite">{{ lastUpdatedLabel }}</span>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isAnyGroupLoading" @click="refreshVisibleGroups">
        <RefreshCw :size="REFRESH_ICON_SIZE" aria-hidden="true" />
        {{ REFRESH_LABEL }}
      </button>
    </div>
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <DashboardGroupPanel
        v-for="groupKey in visibleGroupKeys"
        :key="groupKey"
        :title="findDashboardGroup(groupKey).title"
        :subtitle="readGroupSubtitle(groupKey)"
        :status="resolveDashboardGroupStatus(groupKey, groupStates[groupKey])"
        :error-message="groupStates[groupKey].errorMessage"
        :empty-message="findDashboardGroup(groupKey).emptyMessage"
        :is-busy="groupStates[groupKey].isLoading"
        @retry="retryGroup(groupKey)"
      >
        <template #loading>
          <DashboardGroupSkeleton :group-key="groupKey" />
        </template>
        <template #default>
          <DashboardAttendanceGroup v-if="groupKey === ATTENDANCE_GROUP_KEY" :attendance="groupStates[groupKey].payload" />
          <DashboardEnrollmentGroup v-else-if="groupKey === ENROLLMENT_GROUP_KEY" :enrollment="groupStates[groupKey].payload" />
          <DashboardCollectionsGroup v-else-if="groupKey === COLLECTIONS_GROUP_KEY" :collections="groupStates[groupKey].payload" />
          <DashboardAccountingGroup v-else :accounting="groupStates[groupKey].payload" />
        </template>
      </DashboardGroupPanel>
    </div>
  </div>
</template>
