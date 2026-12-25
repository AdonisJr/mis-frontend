<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import { Pencil, Plus, Star, Trash2 } from '@lucide/vue'
import DataTable from '@/components/DataTable.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import OnboardingTemplateFormModalView from '@/views/OnboardingTemplateFormModalView.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  deleteOnboardingTemplate,
  fetchOnboardingTemplates,
  setDefaultOnboardingTemplate,
} from '@/services/onboardingService.js'
import {
  ONBOARDING_TEMPLATE_COLUMNS,
  buildTemplateDeleteMessage,
  buildTemplateRows,
} from '@/utils/onboardingDisplay.js'

const ROW_KEY = 'id'
const EMPTY_TEXT = 'No onboarding templates yet.'
const DELETE_TITLE = 'Delete template'

const LOAD_FAILED_MESSAGE = 'Could not load the templates.'
const DEFAULT_SUCCESS_MESSAGE = 'Default template set.'
const DEFAULT_FAILED_MESSAGE = 'Could not set the default template.'
const DELETE_SUCCESS_MESSAGE = 'Template deleted.'
const DELETE_FAILED_MESSAGE = 'Could not delete the template.'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const DEFAULT_CHIP_CLASS = 'bg-success-soft text-success'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const templates = ref([])
const isLoading = ref(false)
const isBusy = ref(false)
const isFormOpen = ref(false)
const editingTemplate = ref(null)
const deletingTemplate = ref(null)
let listRequestId = 0

const toast = useToast()

const rows = computed(() => buildTemplateRows(templates.value))
const isDeleteOpen = computed(() => deletingTemplate.value !== null)
const deleteMessage = computed(() => buildTemplateDeleteMessage(deletingTemplate.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadTemplates() {
  const requestId = ++listRequestId
  isLoading.value = true
  try {
    const listResponse = await fetchOnboardingTemplates()
    if (requestId !== listRequestId) return
    templates.value = listResponse?.onboarding_templates ?? []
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

async function makeDefault(row) {
  if (isBusy.value) return
  isBusy.value = true
  try {
    await setDefaultOnboardingTemplate(row.id)
    toast.success(DEFAULT_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DEFAULT_FAILED_MESSAGE)
  } finally {
    isBusy.value = false
    loadTemplates()
  }
}

function cancelDelete() {
  if (isBusy.value) return
  deletingTemplate.value = null
}

async function confirmDelete() {
  if (isBusy.value || deletingTemplate.value === null) return
  isBusy.value = true
  try {
    await deleteOnboardingTemplate(deletingTemplate.value.id)
    toast.success(DELETE_SUCCESS_MESSAGE)
  } catch (error) {
    toastRequestError(error, DELETE_FAILED_MESSAGE)
  } finally {
    isBusy.value = false
    deletingTemplate.value = null
    loadTemplates()
  }
}

onMounted(loadTemplates)
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Onboarding templates</h2>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="openForm(null)">
        <Plus :size="16" aria-hidden="true" />
        Add template
      </button>
    </div>
    <DataTable :columns="ONBOARDING_TEMPLATE_COLUMNS" :rows="rows" :row-key="ROW_KEY" :empty-text="EMPTY_TEXT" :is-loading="isLoading">
      <template #cell-is_default="{ value }">
        <span v-if="value" :class="[CHIP_CLASS, DEFAULT_CHIP_CLASS]">Default</span>
      </template>
      <template #actions="{ row }">
        <div class="flex flex-wrap justify-end gap-2">
          <button
            v-if="!row.is_default"
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            :disabled="isBusy"
            :aria-label="`Make ${row.name} the default`"
            @click="makeDefault(row)"
          >
            <Star :size="16" aria-hidden="true" />
            Make default
          </button>
          <button type="button" :class="SECONDARY_BUTTON_CLASS" :aria-label="`Edit ${row.name}`" @click="openForm(findTemplate(row))">
            <Pencil :size="16" aria-hidden="true" />
            Edit
          </button>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-danger"
            :aria-label="`Delete ${row.name}`"
            @click="deletingTemplate = findTemplate(row)"
          >
            <Trash2 :size="16" aria-hidden="true" />
            Delete
          </button>
        </div>
      </template>
    </DataTable>
  </section>

  <OnboardingTemplateFormModalView
    :is-open="isFormOpen"
    :template="editingTemplate"
    @close="isFormOpen = false"
    @saved="handleSaved"
  />
  <ConfirmDialog
    :is-open="isDeleteOpen"
    :title="DELETE_TITLE"
    :message="deleteMessage"
    confirm-label="Delete"
    is-destructive
    :is-loading="isBusy"
    @confirm="confirmDelete"
    @cancel="cancelDelete"
  />
</template>
