<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Pencil } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HrEmployeeDetailFields from '@/components/HrEmployeeDetailFields.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import TablePagination from '@/components/TablePagination.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import MyChangeRequestFormModalView from '@/views/MyChangeRequestFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { cancelMyChangeRequest, fetchMyChangeRequests, fetchMyProfile } from '@/services/meService.js'
import { useSelfProfileStore } from '@/stores/selfProfileStore.js'
import {
  CHANGE_DECISION_CANCEL,
  OWN_CHANGE_REQUEST_COLUMNS,
  buildChangeDecisionMessage,
  buildChangeRequestRows,
} from '@/utils/changeRequestDisplay.js'
import { buildPersonalRows, formatEmployeeName } from '@/utils/hrEmployeeDisplay.js'
import { NO_RECORD_TEXT, buildMaskedIdRows, buildProfileEmploymentRows } from '@/utils/selfServiceDisplay.js'
import { FIRST_PAGE, isPageBeyondLast } from '@/utils/studentSearch.js'

const ROW_KEY = 'key'
const PERSONAL_TITLE = 'Personal'
const EMPLOYMENT_TITLE = 'Employment'
const IDS_TITLE = 'Government IDs'
const REQUESTS_TITLE = 'My change requests'
const REQUEST_CHANGE_LABEL = 'Request a change'
const CANCEL_LABEL = 'Cancel'
const PENDING_HINT = 'You have a pending change request. Cancel it or wait for HR to decide.'
const EMPTY_REQUESTS_TEXT = 'No change requests yet.'
const CANCEL_DIALOG_TITLE = 'Cancel change request'
const CANCEL_DIALOG_LABEL = 'Cancel request'
const CANCEL_SUCCESS_MESSAGE = 'Change request cancelled.'
const PROFILE_FAILED_MESSAGE = 'Could not load your profile.'
const REQUESTS_FAILED_MESSAGE = 'Could not load your change requests.'
const CANCEL_FAILED_MESSAGE = 'Could not cancel the change request.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'

const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

function createEmptyPageMeta() {
  return { current_page: 1, last_page: 1, per_page: 15, total: 0 }
}

const profile = ref(null)
const failureText = ref('')
const changeRequests = ref([])
const requestPage = ref(FIRST_PAGE)
const pageMeta = ref(createEmptyPageMeta())
const isProfileLoading = ref(false)
const isListLoading = ref(false)
const isFormOpen = ref(false)
const isCancelling = ref(false)
const cancelTarget = ref(null)
let listRequestId = 0

const toast = useToast()
const selfProfileStore = useSelfProfileStore()

const personalRows = computed(() => (profile.value ? buildPersonalRows(profile.value) : []))
const employmentRows = computed(() => (profile.value ? buildProfileEmploymentRows(profile.value) : []))
const idRows = computed(() => buildMaskedIdRows(profile.value))
const requestRows = computed(() => buildChangeRequestRows(changeRequests.value))
const hasPendingRequest = computed(() => profile.value?.has_pending_change_request === true)
const isCancelOpen = computed(() => cancelTarget.value !== null)
const cancelMessage = computed(() => (isCancelOpen.value ? buildChangeDecisionMessage(cancelTarget.value, CHANGE_DECISION_CANCEL) : ''))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadProfile() {
  isProfileLoading.value = true
  try {
    const profileResponse = await fetchMyProfile()
    profile.value = profileResponse?.profile ?? null
    selfProfileStore.replaceProfile(profile.value)
    failureText.value = ''
  } catch (error) {
    profile.value = null
    failureText.value = error.response?.status === HTTP_FORBIDDEN ? NO_RECORD_TEXT : PROFILE_FAILED_MESSAGE
    toastRequestError(error, PROFILE_FAILED_MESSAGE)
  } finally {
    isProfileLoading.value = false
  }
}

async function loadRequests() {
  const requestId = ++listRequestId
  isListLoading.value = true
  try {
    const listResponse = await fetchMyChangeRequests({ page: requestPage.value })
    if (requestId !== listRequestId) return
    if (isPageBeyondLast(listResponse?.meta)) {
      requestPage.value = listResponse.meta.last_page
      loadRequests()
      return
    }
    changeRequests.value = listResponse?.change_requests ?? []
    pageMeta.value = listResponse?.meta ?? createEmptyPageMeta()
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, REQUESTS_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

async function reloadAll() {
  await loadProfile()
  if (profile.value === null) return
  await loadRequests()
}

function changePage(nextPage) {
  if (!Number.isInteger(nextPage) || nextPage < FIRST_PAGE) return
  requestPage.value = nextPage
  loadRequests()
}

function handleSaved() {
  isFormOpen.value = false
  requestPage.value = FIRST_PAGE
  reloadAll()
}

function askCancel(row) {
  cancelTarget.value = changeRequests.value.find((changeRequest) => changeRequest.id === row.id) ?? null
}

async function confirmCancel() {
  if (isCancelling.value || cancelTarget.value === null) return
  isCancelling.value = true
  try {
    await cancelMyChangeRequest(cancelTarget.value.id)
    toast.success(CANCEL_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, CANCEL_FAILED_MESSAGE)
  } finally {
    isCancelling.value = false
    cancelTarget.value = null
    reloadAll()
  }
}

onMounted(reloadAll)
</script>

<template>
  <p v-if="profile === null && !isProfileLoading" class="rounded-lg border border-line bg-surface px-4 py-6 text-sm text-ink-muted" role="status">
    {{ failureText }}
  </p>
  <SkeletonRegion v-else-if="profile === null">
    <SkeletonPanel :action-count="1">
      <SkeletonFieldList :field-count="6" grid-class="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2" />
    </SkeletonPanel>
  </SkeletonRegion>
  <div v-else class="space-y-4">
    <section class="rounded-lg border border-line bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 class="text-sm font-bold text-ink">{{ formatEmployeeName(profile) }}</h2>
          <p class="font-mono text-xs text-ink-muted">{{ profile.employee_no }}</p>
        </div>
        <div class="flex flex-col items-end gap-1">
          <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="hasPendingRequest" @click="isFormOpen = true">
            <Pencil :size="16" aria-hidden="true" />
            {{ REQUEST_CHANGE_LABEL }}
          </button>
          <p v-if="hasPendingRequest" class="text-xs text-ink-muted">{{ PENDING_HINT }}</p>
        </div>
      </div>
      <div class="space-y-4 px-4 py-4">
        <div>
          <h3 class="mb-2 text-sm font-bold text-ink">{{ PERSONAL_TITLE }}</h3>
          <HrEmployeeDetailFields :rows="personalRows" />
        </div>
        <div>
          <h3 class="mb-2 text-sm font-bold text-ink">{{ EMPLOYMENT_TITLE }}</h3>
          <HrEmployeeDetailFields :rows="employmentRows" />
        </div>
        <div>
          <h3 class="mb-2 text-sm font-bold text-ink">{{ IDS_TITLE }}</h3>
          <HrEmployeeDetailFields :rows="idRows" />
        </div>
      </div>
    </section>

    <section class="rounded-lg border border-line bg-surface">
      <div class="border-b border-line px-4 py-3">
        <h2 class="text-sm font-bold text-ink">{{ REQUESTS_TITLE }}</h2>
      </div>
      <DataTable :columns="OWN_CHANGE_REQUEST_COLUMNS" :rows="requestRows" :row-key="ROW_KEY" :empty-text="EMPTY_REQUESTS_TEXT" :is-loading="isListLoading">
        <template #cell-filed="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
        <template #cell-decided="{ value }"><span class="whitespace-nowrap tabular-nums">{{ value }}</span></template>
        <template #cell-status="{ row }">
          <span :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
        </template>
        <template #actions="{ row }">
          <div class="flex justify-end">
            <button v-if="row.canCancel" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-danger" :disabled="isCancelling" @click="askCancel(row)">
              {{ CANCEL_LABEL }}
            </button>
          </div>
        </template>
      </DataTable>
      <TablePagination
        v-if="pageMeta.total > 0"
        :current-page="pageMeta.current_page"
        :last-page="pageMeta.last_page"
        :per-page="pageMeta.per_page"
        :total="pageMeta.total"
        :is-disabled="isListLoading"
        @change-page="changePage"
      />
    </section>

    <MyChangeRequestFormModalView :is-open="isFormOpen" :profile="profile" @close="isFormOpen = false" @saved="handleSaved" />
    <ConfirmDialog
      :is-open="isCancelOpen"
      :title="CANCEL_DIALOG_TITLE"
      :message="cancelMessage"
      :confirm-label="CANCEL_DIALOG_LABEL"
      is-destructive
      :is-loading="isCancelling"
      @confirm="confirmCancel"
      @cancel="cancelTarget = null"
    />
  </div>
</template>
