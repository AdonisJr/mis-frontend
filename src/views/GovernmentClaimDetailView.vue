<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Banknote, Pencil, Printer } from '@lucide/vue'
import GovernmentClaimLinesTable from '@/components/GovernmentClaimLinesTable.vue'
import GovernmentClaimSheet from '@/components/GovernmentClaimSheet.vue'
import GovernmentCollectionList from '@/components/GovernmentCollectionList.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import GovernmentClaimFormModalView from '@/views/GovernmentClaimFormModalView.vue'
import GovernmentClaimLineReasonModalView from '@/views/GovernmentClaimLineReasonModalView.vue'
import GovernmentCollectionFormModalView from '@/views/GovernmentCollectionFormModalView.vue'
import GovernmentCollectionVoidModalView from '@/views/GovernmentCollectionVoidModalView.vue'
import { GOVERNMENT_CLAIMS_ROUTE_NAME } from '@/routeNames.js'
import {
  cancelGovernmentClaim,
  fetchGovernmentClaim,
  submitGovernmentClaim,
} from '@/services/governmentClaimService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import {
  buildCancelClaimConfirmText,
  buildClaimLineRows,
  buildClaimPrintRows,
  buildClaimPrintTotalText,
  buildClaimTotalItems,
  buildCollectionRows,
  buildSubmitClaimConfirmText,
  getClaimStatusChip,
  readClaimActions,
} from '@/utils/governmentClaimDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'
import SkeletonActionRow from '@/components/SkeletonActionRow.vue'
import SkeletonFieldList from '@/components/SkeletonFieldList.vue'
import SkeletonPanel from '@/components/SkeletonPanel.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import SkeletonTable from '@/components/SkeletonTable.vue'
import { buildBlankSkeletonColumns } from '@/utils/skeletonLayout.js'

const HTTP_NOT_FOUND = 404
const HTTP_UNPROCESSABLE_ENTITY = 422
const STATUS_FIELD = 'status'
const DIALOG_SUBMIT = 'submit'
const DIALOG_CANCEL = 'cancel'
const DIALOG_EDIT = 'edit'
const DIALOG_COLLECT = 'collect'
const DIALOG_VOID = 'void'
const DIALOG_LINE = 'line'
const LINE_MODE_DISALLOW = 'disallow'
const LINE_MODE_UNDO = 'undo'
const NOT_FOUND_TEXT = 'This government claim does not exist.'
const BACK_LABEL = 'Back to government claims'
const SKELETON_LINE_COLUMNS = buildBlankSkeletonColumns(6)
const SKELETON_COLLECTION_COLUMNS = buildBlankSkeletonColumns(8)
const SKELETON_CELL_CLASS = 'px-4 py-2'
const LOAD_FAILED_MESSAGE = 'Could not load the government claim.'
const ACTION_FAILED_MESSAGE = 'Could not update the claim.'
const SUBMITTED_MESSAGE = 'Claim submitted.'
const CANCELLED_MESSAGE = 'Claim cancelled.'
const CHANGED_PANEL_TEXT =
  'Some students were re-assessed after this claim. The claimed amounts are kept; the current amounts are shown beside them.'
const CHIP_CLASS = 'inline-block rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const TERM_CLASS = 'text-xs font-semibold uppercase tracking-wider text-ink-muted'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const DESTRUCTIVE_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-danger hover:bg-danger-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const toast = useToast()

const claim = ref(null)
const isClaimLoading = ref(false)
const isNotFound = ref(false)
const isActing = ref(false)
const openDialog = ref(null)
const voidingCollection = ref(null)
const reasonLine = ref(null)
const reasonMode = ref(LINE_MODE_DISALLOW)
let claimRequestId = 0

const claimId = computed(() => toRecordId(route.params.claimId))
const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)
const statusChip = computed(() => getClaimStatusChip(claim.value?.status))
const actions = computed(() => readClaimActions(claim.value))
const lineRows = computed(() => buildClaimLineRows(claim.value))
const collectionRows = computed(() => buildCollectionRows(claim.value))
const totalItems = computed(() => buildClaimTotalItems(claim.value))
const printRows = computed(() => buildClaimPrintRows(claim.value))
const printTotalText = computed(() => buildClaimPrintTotalText(claim.value))
const hasChangedLines = computed(() => claim.value?.has_changed_lines === true)
const isDisabled = computed(() => isActing.value || openDialog.value !== null)
const headerItems = computed(() => [
  { key: 'year', label: 'School year', text: claim.value.school_year?.name ?? NO_VALUE_LABEL },
  { key: 'program', label: 'Program', text: claim.value.program?.name ?? NO_VALUE_LABEL },
  { key: 'date', label: 'Claim date', text: formatDisplayDate(claim.value.claim_date) },
  { key: 'reference', label: 'Reference no.', text: claim.value.reference_no || NO_VALUE_LABEL },
  { key: 'created', label: 'Created by', text: claim.value.created_by?.name ?? NO_VALUE_LABEL },
  { key: 'submitted', label: 'Submitted by', text: claim.value.submitted_by?.name ?? NO_VALUE_LABEL },
])
const submitMessage = computed(() => buildSubmitClaimConfirmText(claim.value))
const cancelMessage = computed(() => buildCancelClaimConfirmText(claim.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadClaim() {
  const requestId = ++claimRequestId
  isNotFound.value = false
  if (claimId.value === null) {
    claim.value = null
    isNotFound.value = true
    return
  }
  isClaimLoading.value = true
  try {
    const claimResponse = await fetchGovernmentClaim(claimId.value)
    if (requestId !== claimRequestId) return
    claim.value = claimResponse?.government_claim ?? null
  } catch (error) {
    if (requestId !== claimRequestId) return
    claim.value = null
    isNotFound.value = error.response?.status === HTTP_NOT_FOUND
    if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === claimRequestId) isClaimLoading.value = false
  }
}

function closeDialogs() {
  openDialog.value = null
  voidingCollection.value = null
  reasonLine.value = null
}

function applyChangedClaim(changedClaim) {
  closeDialogs()
  if (changedClaim) {
    claim.value = changedClaim
    return
  }
  loadClaim()
}

function openReasonDialog(lineRow, lineMode) {
  reasonLine.value = lineRow
  reasonMode.value = lineMode
  openDialog.value = DIALOG_LINE
}

function openVoidDialog(collectionRow) {
  voidingCollection.value = collectionRow
  openDialog.value = DIALOG_VOID
}

function applyActionError(error) {
  const statusMessage = error.response?.data?.errors?.[STATUS_FIELD]?.[0]
  if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY && statusMessage) {
    toast.error(statusMessage)
    closeDialogs()
    loadClaim()
    return
  }
  toastRequestError(error, ACTION_FAILED_MESSAGE)
}

async function runClaimAction(sendRequest, successMessage) {
  if (isActing.value) return
  isActing.value = true
  try {
    const actionResponse = await sendRequest(claim.value.id)
    toast.success(successMessage)
    applyChangedClaim(actionResponse.government_claim)
  } catch (error) {
    applyActionError(error)
  } finally {
    isActing.value = false
  }
}

function confirmSubmit() {
  return runClaimAction(submitGovernmentClaim, SUBMITTED_MESSAGE)
}

function confirmCancel() {
  return runClaimAction(cancelGovernmentClaim, CANCELLED_MESSAGE)
}

function printClaim() {
  window.print()
}

watch(claimId, loadClaim, { immediate: true })
</script>

<template>
  <SkeletonRegion v-if="isClaimLoading && !claim" class="space-y-4">
    <SkeletonActionRow :action-count="0" />
    <SkeletonPanel has-chip :action-count="2">
      <SkeletonFieldList :field-count="3" grid-class="grid grid-cols-1 gap-3 px-4 py-3 text-sm sm:grid-cols-3" />
      <SkeletonFieldList
        :field-count="4"
        grid-class="grid grid-cols-2 gap-3 border-t border-line px-4 py-3 text-sm sm:grid-cols-4"
      />
    </SkeletonPanel>
    <SkeletonPanel>
      <SkeletonTable :columns="SKELETON_LINE_COLUMNS" :cell-class="SKELETON_CELL_CLASS" />
    </SkeletonPanel>
    <SkeletonPanel>
      <SkeletonTable :columns="SKELETON_COLLECTION_COLUMNS" :cell-class="SKELETON_CELL_CLASS" :row-count="3" />
    </SkeletonPanel>
  </SkeletonRegion>

  <section v-if="isNotFound" class="rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ NOT_FOUND_TEXT }}</p>
    <RouterLink :to="{ name: GOVERNMENT_CLAIMS_ROUTE_NAME }" :class="LINK_CLASS" class="mt-2 inline-block">
      {{ BACK_LABEL }}
    </RouterLink>
  </section>

  <template v-if="claim">
    <div class="space-y-4 print:hidden">
      <RouterLink :to="{ name: GOVERNMENT_CLAIMS_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>

      <section class="rounded-lg border border-line bg-surface">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div class="flex items-center gap-2">
            <h2 class="font-mono text-sm font-bold tabular-nums text-ink">{{ claim.claim_number }}</h2>
            <span v-if="statusChip" :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button v-if="actions.canEditLines" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isDisabled" @click="openDialog = DIALOG_EDIT">
              <Pencil :size="16" aria-hidden="true" />
              Edit lines
            </button>
            <button v-if="actions.canCancel" type="button" :class="DESTRUCTIVE_BUTTON_CLASS" :disabled="isDisabled" @click="openDialog = DIALOG_CANCEL">
              Cancel draft
            </button>
            <button v-if="actions.canSubmit" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isDisabled" @click="openDialog = DIALOG_SUBMIT">
              Submit
            </button>
            <button v-if="actions.canRecordCollection" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isDisabled" @click="openDialog = DIALOG_COLLECT">
              <Banknote :size="16" aria-hidden="true" />
              Record collection
            </button>
            <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="printClaim">
              <Printer :size="16" aria-hidden="true" />
              Print
            </button>
          </div>
        </div>
        <dl class="grid grid-cols-1 gap-3 px-4 py-3 text-sm sm:grid-cols-3">
          <div v-for="headerItem in headerItems" :key="headerItem.key">
            <dt :class="TERM_CLASS">{{ headerItem.label }}</dt>
            <dd class="text-ink">{{ headerItem.text }}</dd>
          </div>
        </dl>
        <dl class="grid grid-cols-2 gap-3 border-t border-line px-4 py-3 text-sm tabular-nums sm:grid-cols-4">
          <div v-for="totalItem in totalItems" :key="totalItem.key">
            <dt :class="TERM_CLASS">{{ totalItem.label }}</dt>
            <dd class="font-bold text-ink">{{ totalItem.text }}</dd>
          </div>
        </dl>
      </section>

      <p v-if="hasChangedLines" role="status" class="rounded-lg border border-line bg-warning-soft px-4 py-3 text-sm text-warning">
        {{ CHANGED_PANEL_TEXT }}
      </p>

      <section class="rounded-lg border border-line bg-surface">
        <div class="border-b border-line px-4 py-3">
          <h3 class="text-sm font-bold text-ink">Students</h3>
        </div>
        <GovernmentClaimLinesTable
          :rows="lineRows"
          :is-disabled="isDisabled"
          @disallow="openReasonDialog($event, LINE_MODE_DISALLOW)"
          @undo="openReasonDialog($event, LINE_MODE_UNDO)"
        />
      </section>

      <section class="rounded-lg border border-line bg-surface">
        <div class="border-b border-line px-4 py-3">
          <h3 class="text-sm font-bold text-ink">Collections</h3>
        </div>
        <GovernmentCollectionList :rows="collectionRows" :is-disabled="isDisabled" @void="openVoidDialog" />
      </section>
    </div>

    <div class="hidden print:block">
      <GovernmentClaimSheet :claim="claim" :print-rows="printRows" :total-text="printTotalText" :school-name="schoolName" />
    </div>

    <ConfirmDialog
      :is-open="openDialog === DIALOG_SUBMIT"
      title="Submit claim"
      :message="submitMessage"
      confirm-label="Submit"
      :is-loading="isActing"
      @confirm="confirmSubmit"
      @cancel="closeDialogs"
    />
    <ConfirmDialog
      :is-open="openDialog === DIALOG_CANCEL"
      title="Cancel draft"
      :message="cancelMessage"
      confirm-label="Cancel draft"
      is-destructive
      :is-loading="isActing"
      @confirm="confirmCancel"
      @cancel="closeDialogs"
    />
    <GovernmentClaimFormModalView
      :is-open="openDialog === DIALOG_EDIT"
      :claim="claim"
      @close="closeDialogs"
      @saved="applyChangedClaim"
    />
    <GovernmentCollectionFormModalView
      :is-open="openDialog === DIALOG_COLLECT"
      :claim="claim"
      @close="closeDialogs"
      @saved="applyChangedClaim"
    />
    <GovernmentCollectionVoidModalView
      :is-open="openDialog === DIALOG_VOID"
      :collection-row="voidingCollection"
      @close="closeDialogs"
      @changed="applyChangedClaim"
    />
    <GovernmentClaimLineReasonModalView
      :is-open="openDialog === DIALOG_LINE"
      :line-row="reasonLine"
      :mode="reasonMode"
      @close="closeDialogs"
      @changed="applyChangedClaim"
    />
  </template>
</template>
