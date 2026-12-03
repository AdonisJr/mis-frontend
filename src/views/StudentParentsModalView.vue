<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { UserRoundPlus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import Modal from '@/components/modal/Modal.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import ParentRowActions from '@/components/ParentRowActions.vue'
import ParentAccountActionModalView from '@/views/ParentAccountActionModalView.vue'
import StudentParentLinkModalView from '@/views/StudentParentLinkModalView.vue'
import { fetchStudentParents, unlinkStudentParent } from '@/services/parentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import {
  MOBILE_ACCOUNT_ACTION_DEACTIVATE,
  MOBILE_ACCOUNT_ACTION_REACTIVATE,
  MOBILE_ACCOUNT_ACTION_RESET,
  getMobileAccountStatusChip,
} from '@/utils/mobileAccountDisplay.js'
import { buildUnlinkConfirmMessage, formatMobileNumber } from '@/utils/parentDisplay.js'

const PANEL_TITLE = 'Parents'
const PANEL_COLUMNS = [
  { key: 'name', label: 'Parent' },
  { key: 'relationship', label: 'Relationship' },
  { key: 'status', label: 'Status' },
]
const ROW_KEY = 'id'
const EMPTY_TEXT = 'No parents linked yet.'
const LOAD_FAILED_MESSAGE = 'Could not load the parents.'
const UNLINKED_MESSAGE = 'Parent unlinked.'
const UNLINK_FAILED_MESSAGE = 'Could not unlink the parent.'
const UNLINK_TITLE = 'Unlink parent'
const UNLINK_LABEL = 'Unlink'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  student: { type: Object, default: null },
})

const emit = defineEmits(['close'])

const linkedParents = ref([])
const isListLoading = ref(false)
const hasListLoadFailed = ref(false)
const isLinkOpen = ref(false)
const accountAction = ref(null)
const unlinkingParent = ref(null)
const isUnlinking = ref(false)
let listRequestId = 0

const toast = useToast()

const studentName = computed(() => formatEnrollmentStudentName(props.student))
const isPanelOpen = computed(
  () => props.student !== null && !isLinkOpen.value && accountAction.value === null && unlinkingParent.value === null,
)
const unlinkMessage = computed(() =>
  unlinkingParent.value ? buildUnlinkConfirmMessage(unlinkingParent.value, studentName.value) : '',
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadLinkedParents() {
  const requestId = ++listRequestId
  hasListLoadFailed.value = false
  isListLoading.value = true
  try {
    const listResponse = await fetchStudentParents(props.student.id)
    if (requestId !== listRequestId) return
    linkedParents.value = listResponse?.parents ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    hasListLoadFailed.value = true
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isListLoading.value = false
  }
}

function requestAccountAction(linkedParent, action) {
  accountAction.value = { parent: linkedParent, action }
}

function requestUnlink(linkedParent) {
  unlinkingParent.value = linkedParent
}

function cancelUnlink() {
  if (isUnlinking.value) return
  unlinkingParent.value = null
}

async function confirmUnlink() {
  if (isUnlinking.value) return
  isUnlinking.value = true
  try {
    await unlinkStudentParent(props.student.id, unlinkingParent.value.id)
    toast.success(UNLINKED_MESSAGE)
  } catch (error) {
    toastRequestError(error, UNLINK_FAILED_MESSAGE)
  } finally {
    isUnlinking.value = false
    unlinkingParent.value = null
    loadLinkedParents()
  }
}

function closePanel() {
  if (isUnlinking.value) return
  emit('close')
}

watch(
  () => props.student?.id,
  (studentId) => {
    listRequestId += 1
    linkedParents.value = []
    hasListLoadFailed.value = false
    isLinkOpen.value = false
    accountAction.value = null
    unlinkingParent.value = null
    if (studentId === undefined) return
    loadLinkedParents()
  },
  { immediate: true },
)
</script>

<template>
  <Modal :is-open="isPanelOpen" :title="PANEL_TITLE" @close="closePanel">
    <div class="flex flex-col gap-3">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-sm font-bold text-ink">{{ studentName }}</p>
          <p class="text-xs text-ink-muted">LRN <span class="font-mono">{{ student?.lrn }}</span></p>
        </div>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="isLinkOpen = true">
          <UserRoundPlus :size="16" aria-hidden="true" />
          Link parent
        </button>
      </div>
      <p v-if="hasListLoadFailed" class="text-sm text-danger">{{ LOAD_FAILED_MESSAGE }}</p>
      <DataTable
        v-else
        :columns="PANEL_COLUMNS"
        :rows="linkedParents"
        :row-key="ROW_KEY"
        :empty-text="EMPTY_TEXT"
        :is-loading="isListLoading"
      >
        <template #cell-name="{ row }">
          <span class="block font-semibold">{{ row.name }}</span>
          <span class="text-xs tabular-nums text-ink-muted">{{ formatMobileNumber(row.mobile_number) }}</span>
        </template>
        <template #cell-status="{ row }">
          <span :class="[CHIP_CLASS, getMobileAccountStatusChip(row.status).colorClass]">
            {{ getMobileAccountStatusChip(row.status).label }}
          </span>
        </template>
        <template #actions="{ row }">
          <ParentRowActions
            :status="row.status"
            :is-busy="isUnlinking"
            is-unlink-shown
            @reset="requestAccountAction(row, MOBILE_ACCOUNT_ACTION_RESET)"
            @deactivate="requestAccountAction(row, MOBILE_ACCOUNT_ACTION_DEACTIVATE)"
            @reactivate="requestAccountAction(row, MOBILE_ACCOUNT_ACTION_REACTIVATE)"
            @unlink="requestUnlink(row)"
          />
        </template>
      </DataTable>
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isUnlinking" @click="closePanel">Close</button>
    </template>
  </Modal>

  <ConfirmDialog
    :is-open="unlinkingParent !== null"
    :title="UNLINK_TITLE"
    :message="unlinkMessage"
    :confirm-label="UNLINK_LABEL"
    is-destructive
    :is-loading="isUnlinking"
    @confirm="confirmUnlink"
    @cancel="cancelUnlink"
  />

  <StudentParentLinkModalView
    :student="isLinkOpen ? student : null"
    :linked-parents="linkedParents"
    @linked="loadLinkedParents"
    @close="isLinkOpen = false"
  />

  <ParentAccountActionModalView
    :account-action="accountAction"
    @changed="loadLinkedParents"
    @close="accountAction = null"
  />
</template>
