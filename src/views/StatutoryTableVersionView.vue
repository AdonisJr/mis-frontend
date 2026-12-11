<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from 'vue-toastification'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import StatutoryRowsSection from '@/components/StatutoryRowsSection.vue'
import StatutoryVersionHeaderFields from '@/components/StatutoryVersionHeaderFields.vue'
import { STATUTORY_TABLES_ROUTE_NAME } from '@/routeNames.js'
import { STATUTORY_TABLE_ACTIVATOR_ROLES } from '@/routeRoles.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  activateStatutoryTable,
  deleteStatutoryTable,
  fetchStatutoryTable,
  updateStatutoryTable,
} from '@/services/statutoryTableService.js'
import { useAuthStore } from '@/stores/authStore.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import {
  ROW_COLUMNS_BY_AGENCY,
  VERSION_STATUS_ACTIVE,
  VERSION_STATUS_DRAFT,
  buildActivateVersionMessage,
  buildDeleteVersionMessage,
  formatEffectivePeriod,
  getAgencyLabel,
  getVersionStatusChip,
} from '@/utils/statutoryTableDisplay.js'
import { buildFormFromVersion, buildVersionPayload, findVersionFormErrors } from '@/utils/statutoryTableForm.js'

const HTTP_NOT_FOUND = 404
const HTTP_UNPROCESSABLE_ENTITY = 422
const DIALOG_ACTIVATE = 'activate'
const DIALOG_DELETE = 'delete'
const NO_DIALOG = ''
const DATE_PART_LENGTH = 10
const NOT_FOUND_TEXT = 'This version does not exist.'
const BACK_LABEL = 'Back to statutory tables'
const ACTIVE_LOCKED_TEXT = 'Active versions cannot be edited or deleted. Copy it as a new version instead.'
const SAVE_BEFORE_ACTIVATE_TEXT = 'Save your changes before activating.'
const ACTIVATE_TITLE = 'Activate version'
const ACTIVATE_CONFIRM_LABEL = 'Activate'
const DELETE_TITLE = 'Delete draft'
const DELETE_CONFIRM_LABEL = 'Delete'
const FIX_ERRORS_MESSAGE = 'Fix the highlighted fields, then save.'
const SAVE_SUCCESS_MESSAGE = 'Version saved.'
const DELETE_SUCCESS_MESSAGE = 'Draft deleted.'
const ACTIVATE_SUCCESS_MESSAGE = 'Version activated.'
const LOAD_FAILED_MESSAGE = 'Could not load the version.'
const SAVE_FAILED_MESSAGE = 'Could not save the version.'
const DELETE_FAILED_MESSAGE = 'Could not delete the draft.'
const ACTIVATE_FAILED_MESSAGE = 'Could not activate the version.'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DESTRUCTIVE_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-danger px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-danger/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const authStore = useAuthStore()

const version = ref(null)
const versionForm = ref(null)
const baselineJson = ref('')
const fieldErrors = ref({})
const isLoading = ref(false)
const isNotFound = ref(false)
const isSaving = ref(false)
const isActivating = ref(false)
const isDeleting = ref(false)
const openDialog = ref(NO_DIALOG)
let versionRequestId = 0

const versionId = computed(() => toRecordId(route.params.versionId))
const isBusy = computed(() => isSaving.value || isActivating.value || isDeleting.value)
const isEditable = computed(() => version.value?.is_editable === true)
const isActive = computed(() => version.value?.status === VERSION_STATUS_ACTIVE)
const isFormDirty = computed(() => versionForm.value !== null && JSON.stringify(versionForm.value) !== baselineJson.value)
const canActivate = computed(
  () => version.value?.status === VERSION_STATUS_DRAFT && authStore.hasAnyRole(STATUTORY_TABLE_ACTIVATOR_ROLES),
)
const statusChip = computed(() => getVersionStatusChip(version.value?.status))
const backLocation = computed(() => {
  const agencyQuery = version.value ? { agency: version.value.agency } : {}
  return { name: STATUTORY_TABLES_ROUTE_NAME, query: agencyQuery }
})
const activatedText = computed(() => {
  const activatedAt = version.value?.activated_at
  return activatedAt ? formatDisplayDate(String(activatedAt).slice(0, DATE_PART_LENGTH)) : ''
})
const headerValue = computed(() => ({
  effective_from: versionForm.value?.effective_from ?? '',
  effective_to: versionForm.value?.effective_to ?? '',
  source_circular: versionForm.value?.source_circular ?? '',
}))
const isConfirmOpen = computed(() => openDialog.value !== NO_DIALOG)
const isDeleteDialog = computed(() => openDialog.value === DIALOG_DELETE)
const confirmTitle = computed(() => (isDeleteDialog.value ? DELETE_TITLE : ACTIVATE_TITLE))
const confirmLabel = computed(() => (isDeleteDialog.value ? DELETE_CONFIRM_LABEL : ACTIVATE_CONFIRM_LABEL))
const confirmMessage = computed(() =>
  isDeleteDialog.value ? buildDeleteVersionMessage(version.value) : buildActivateVersionMessage(version.value),
)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function applyVersion(nextVersion) {
  version.value = nextVersion
  versionForm.value = buildFormFromVersion(nextVersion)
  baselineJson.value = JSON.stringify(versionForm.value)
  fieldErrors.value = {}
}

async function loadVersion() {
  const requestId = ++versionRequestId
  isNotFound.value = false
  if (versionId.value === null) {
    version.value = null
    isNotFound.value = true
    return
  }
  isLoading.value = true
  try {
    const versionResponse = await fetchStatutoryTable(versionId.value)
    if (requestId !== versionRequestId) return
    applyVersion(versionResponse.statutory_table)
  } catch (error) {
    if (requestId !== versionRequestId) return
    version.value = null
    isNotFound.value = error.response?.status === HTTP_NOT_FOUND
    if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === versionRequestId) isLoading.value = false
  }
}

function applyRequestError(error, fallbackMessage) {
  const status = error.response?.status
  const validationErrors = error.response?.data?.errors
  if (status === HTTP_UNPROCESSABLE_ENTITY && validationErrors) {
    fieldErrors.value = validationErrors
    toast.error(FIX_ERRORS_MESSAGE)
    return
  }
  if (status === HTTP_NOT_FOUND) return loadVersion()
  toastRequestError(error, fallbackMessage)
  if (status === HTTP_UNPROCESSABLE_ENTITY) loadVersion()
}

function updateHeader(nextHeader) {
  versionForm.value = { ...versionForm.value, ...nextHeader }
}

function updateRowGroups(nextRowGroups) {
  versionForm.value = { ...versionForm.value, row_groups: nextRowGroups }
}

async function saveVersion() {
  if (isBusy.value || !isEditable.value) return
  fieldErrors.value = findVersionFormErrors(versionForm.value)
  if (Object.keys(fieldErrors.value).length > 0) {
    toast.error(FIX_ERRORS_MESSAGE)
    return
  }
  isSaving.value = true
  try {
    const saveResponse = await updateStatutoryTable(version.value.id, buildVersionPayload(versionForm.value))
    applyVersion(saveResponse.statutory_table)
    toast.success(SAVE_SUCCESS_MESSAGE)
  } catch (error) {
    applyRequestError(error, SAVE_FAILED_MESSAGE)
  } finally {
    isSaving.value = false
  }
}

function closeDialog() {
  if (isBusy.value) return
  openDialog.value = NO_DIALOG
}

async function confirmDelete() {
  const deletedAgency = version.value.agency
  isDeleting.value = true
  try {
    await deleteStatutoryTable(version.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
    router.push({ name: STATUTORY_TABLES_ROUTE_NAME, query: { agency: deletedAgency } })
  } catch (error) {
    applyRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isDeleting.value = false
    openDialog.value = NO_DIALOG
  }
}

async function confirmActivate() {
  isActivating.value = true
  try {
    const activateResponse = await activateStatutoryTable(version.value.id)
    applyVersion(activateResponse.statutory_table)
    toast.success(ACTIVATE_SUCCESS_MESSAGE)
  } catch (error) {
    applyRequestError(error, ACTIVATE_FAILED_MESSAGE)
  } finally {
    isActivating.value = false
    openDialog.value = NO_DIALOG
  }
}

function confirmDialog() {
  if (isBusy.value) return
  if (isDeleteDialog.value) confirmDelete()
  else confirmActivate()
}

watch(versionId, loadVersion, { immediate: true })
</script>

<template>
  <SkeletonRegion v-if="isLoading && !version" class="space-y-4">
    <SkeletonPanel has-chip :action-count="2">
      <SkeletonFieldList :field-count="3" grid-class="grid gap-3 px-4 py-3 text-sm sm:grid-cols-2" />
      <div class="overflow-x-auto border-t border-line">
        <SkeletonTable :columns="ROW_COLUMNS_BY_AGENCY.sss" />
      </div>
    </SkeletonPanel>
  </SkeletonRegion>

  <section v-if="isNotFound" class="rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ NOT_FOUND_TEXT }}</p>
    <RouterLink :to="backLocation" :class="LINK_CLASS" class="mt-2 inline-block">{{ BACK_LABEL }}</RouterLink>
  </section>

  <div v-if="version && versionForm" class="space-y-4">
    <RouterLink :to="backLocation" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>

    <section class="rounded-lg border border-line bg-surface">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-sm font-bold text-ink">{{ getAgencyLabel(version.agency) }}</h2>
          <span :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
          <span class="text-sm text-ink-muted">{{ formatEffectivePeriod(version) }}</span>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <p v-if="canActivate && isFormDirty" class="text-xs text-ink-muted">{{ SAVE_BEFORE_ACTIVATE_TEXT }}</p>
          <button
            v-if="canActivate"
            type="button"
            :class="PRIMARY_BUTTON_CLASS"
            :disabled="isBusy || isFormDirty"
            @click="openDialog = DIALOG_ACTIVATE"
          >
            Activate
          </button>
          <button v-if="isEditable" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy" @click="saveVersion">
            {{ isSaving ? 'Saving…' : 'Save' }}
          </button>
          <button v-if="isEditable" type="button" :class="DESTRUCTIVE_BUTTON_CLASS" :disabled="isBusy" @click="openDialog = DIALOG_DELETE">
            Delete
          </button>
        </div>
      </div>

      <dl class="grid gap-3 px-4 py-3 text-sm sm:grid-cols-2">
        <div>
          <dt class="text-xs text-ink-muted">Source circular</dt>
          <dd class="text-ink">{{ version.source_circular }}</dd>
        </div>
        <div v-if="activatedText">
          <dt class="text-xs text-ink-muted">Activated</dt>
          <dd class="text-ink">{{ activatedText }}</dd>
        </div>
      </dl>
      <p v-if="isActive" class="border-t border-line px-4 py-3 text-sm text-ink-muted">{{ ACTIVE_LOCKED_TEXT }}</p>

      <div v-if="isEditable" class="border-t border-line px-4 py-4">
        <StatutoryVersionHeaderFields
          :model-value="headerValue"
          :field-errors="fieldErrors"
          :is-disabled="isBusy"
          @update:model-value="updateHeader"
        />
      </div>

      <div class="border-t border-line">
        <StatutoryRowsSection
          :agency="version.agency"
          :api-version="version"
          :row-groups="versionForm.row_groups"
          :field-errors="fieldErrors"
          :is-editable="isEditable"
          :is-disabled="isBusy"
          @update:row-groups="updateRowGroups"
        />
      </div>
    </section>
  </div>

  <ConfirmDialog
    :is-open="isConfirmOpen"
    :title="confirmTitle"
    :message="confirmMessage"
    :confirm-label="confirmLabel"
    :is-destructive="isDeleteDialog"
    :is-loading="isActivating || isDeleting"
    @confirm="confirmDialog"
    @cancel="closeDialog"
  />
</template>
