<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Copy, Plus } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import HrCatalogFilterBar from '@/components/HrCatalogFilterBar.vue'
import HrCatalogRowActions from '@/components/HrCatalogRowActions.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import ReviewTemplateCopyModalView from '@/views/ReviewTemplateCopyModalView.vue'
import ReviewTemplateFormModalView from '@/views/ReviewTemplateFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  deactivateReviewTemplate,
  deleteReviewTemplate,
  fetchReviewTemplates,
  reactivateReviewTemplate,
} from '@/services/performanceService.js'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { buildCatalogDeactivateMessage } from '@/utils/hrCatalogDisplay.js'
import {
  REVIEW_TEMPLATE_COLUMNS,
  buildTemplateDeleteMessage,
  buildTemplateRows,
  filterTemplateRows,
} from '@/utils/reviewTemplateDisplay.js'

const ROW_KEY = 'id'
const EMPTY_TEXT = 'No review templates yet.'
const NO_MATCH_TEXT = 'No review templates match the filter.'
const DELETE_TITLE = 'Delete template'
const DEACTIVATE_TITLE = 'Deactivate template'
const LOAD_FAILED_MESSAGE = 'Could not load the templates.'
const DELETE_SUCCESS_MESSAGE = 'Template deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the template.'
const DEACTIVATE_SUCCESS_MESSAGE = 'Template deactivated.'
const DEACTIVATE_FAILED_MESSAGE = 'Could not deactivate the template.'
const REACTIVATE_SUCCESS_MESSAGE = 'Template reactivated.'
const REACTIVATE_FAILED_MESSAGE = 'Could not reactivate the template.'
const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const templates = ref([])
const filters = ref({ search: '', status: '' })
const isLoading = ref(false)
const isBusy = ref(false)
const isFormOpen = ref(false)
const editingTemplate = ref(null)
const copyingTemplate = ref(null)
const deletingTemplate = ref(null)
const deactivatingTemplate = ref(null)
let listRequestId = 0

const toast = useToast()

const rows = computed(() => filterTemplateRows(buildTemplateRows(templates.value), filters.value))
const hasFilter = computed(() => filters.value.search !== '' || filters.value.status !== '')
const isDeleteOpen = computed(() => deletingTemplate.value !== null)
const isDeactivateOpen = computed(() => deactivatingTemplate.value !== null)
const deleteMessage = computed(() => buildTemplateDeleteMessage(deletingTemplate.value))
const deactivateMessage = computed(() => buildCatalogDeactivateMessage(`the template "${deactivatingTemplate.value?.name}"`))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function toastStateRefusal(error, fallbackMessage) {
  const routedError = routeValidationError(error, NO_ERROR_KEYS)
  if (routedError.shouldReload) return toast.error(routedError.message || fallbackMessage)
  toastRequestError(error, fallbackMessage)
}

async function loadTemplates() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchReviewTemplates()
    if (requestId !== listRequestId) return
    templates.value = listResponse?.review_templates ?? []
  } catch (error) {
    if (requestId !== listRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === listRequestId) isLoading.value = false
  }
}

function findTemplate(row) {
  return templates.value.find((template) => template.id === row.id) ?? null
}

function openForm(template) {
  editingTemplate.value = template
  isFormOpen.value = true
}

function handleSaved() {
  isFormOpen.value = false
  loadTemplates()
}

function startCopyFromForm() {
  copyingTemplate.value = editingTemplate.value
  isFormOpen.value = false
}

function handleCopied(copiedTemplate) {
  copyingTemplate.value = null
  loadTemplates()
  openForm(copiedTemplate)
}

async function runTemplateCall(templateCall, messages) {
  if (isBusy.value) return
  isBusy.value = true
  try {
    await templateCall()
    toast.success(messages.success)
  } catch (error) {
    toastStateRefusal(error, messages.failed)
  } finally {
    isBusy.value = false
    deletingTemplate.value = null
    deactivatingTemplate.value = null
    loadTemplates()
  }
}

function confirmDelete() {
  const templateId = deletingTemplate.value?.id
  if (templateId === undefined) return
  runTemplateCall(() => deleteReviewTemplate(templateId), { success: DELETE_SUCCESS_MESSAGE, failed: DELETE_FAILED_MESSAGE })
}

function confirmDeactivate() {
  const templateId = deactivatingTemplate.value?.id
  if (templateId === undefined) return
  runTemplateCall(() => deactivateReviewTemplate(templateId), { success: DEACTIVATE_SUCCESS_MESSAGE, failed: DEACTIVATE_FAILED_MESSAGE })
}

function reactivateTemplate(row) {
  runTemplateCall(() => reactivateReviewTemplate(row.id), { success: REACTIVATE_SUCCESS_MESSAGE, failed: REACTIVATE_FAILED_MESSAGE })
}

function cancelConfirm() {
  if (isBusy.value) return
  deletingTemplate.value = null
  deactivatingTemplate.value = null
}

onMounted(loadTemplates)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Review templates</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openForm(null)">
        <Plus :size="16" aria-hidden="true" />
        Add template
      </button>
    </div>
    <HrCatalogFilterBar
      v-model:search="filters.search"
      v-model:status="filters.status"
      id-prefix="review-templates"
      search-placeholder="Type a name or who it applies to"
    />
    <DataTable
      :columns="REVIEW_TEMPLATE_COLUMNS"
      :rows="rows"
      :row-key="ROW_KEY"
      :empty-text="hasFilter ? NO_MATCH_TEXT : EMPTY_TEXT"
      :is-loading="isLoading"
    >
      <template #cell-name="{ value }">
        <span class="block max-w-60 truncate font-semibold" :title="value">{{ value }}</span>
      </template>
      <template #cell-state="{ value }">
        <span :class="[CHIP_CLASS, value.colorClass]">{{ value.label }}</span>
      </template>
      <template #actions="{ row }">
        <div class="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            :disabled="isBusy"
            :aria-label="`Copy ${row.name}`"
            @click="copyingTemplate = findTemplate(row)"
          >
            <Copy :size="16" aria-hidden="true" />
            <span class="hidden sm:inline">Copy</span>
          </button>
          <HrCatalogRowActions
            :record="row.actionRecord"
            :record-label="row.name"
            @edit="openForm(findTemplate(row))"
            @deactivate="deactivatingTemplate = findTemplate(row)"
            @reactivate="reactivateTemplate(row)"
            @delete="deletingTemplate = findTemplate(row)"
          />
        </div>
      </template>
    </DataTable>
  </section>

  <ReviewTemplateFormModalView
    :is-open="isFormOpen"
    :template="editingTemplate"
    @close="isFormOpen = false"
    @saved="handleSaved"
    @stale="loadTemplates"
    @copy="startCopyFromForm"
  />
  <ReviewTemplateCopyModalView :template="copyingTemplate" @close="copyingTemplate = null" @copied="handleCopied" />
  <ConfirmDialog
    :is-open="isDeleteOpen"
    :title="DELETE_TITLE"
    :message="deleteMessage"
    confirm-label="Delete"
    is-destructive
    :is-loading="isBusy"
    @confirm="confirmDelete"
    @cancel="cancelConfirm"
  />
  <ConfirmDialog
    :is-open="isDeactivateOpen"
    :title="DEACTIVATE_TITLE"
    :message="deactivateMessage"
    confirm-label="Deactivate"
    is-destructive
    :is-loading="isBusy"
    @confirm="confirmDeactivate"
    @cancel="cancelConfirm"
  />
</template>
