<script setup>
import { computed, onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'
import OnboardingChecklistItemRow from '@/components/OnboardingChecklistItemRow.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import SkeletonItemList from '@/components/SkeletonItemList.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  createEmployeeOnboardingChecklist,
  fetchEmployeeOnboardingChecklist,
  fetchOnboardingTemplates,
  updateOnboardingChecklistItem,
} from '@/services/onboardingService.js'
import { pickDefaultTemplateId } from '@/utils/hireForm.js'
import { NO_ERROR_KEYS, routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { buildChecklistItemRows, buildChecklistSummary } from '@/utils/onboardingDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

const TEMPLATE_SELECT_ID = 'employee-onboarding-template'
const NO_CHECKLIST_TEXT = 'No onboarding checklist yet.'

const LOAD_FAILED_MESSAGE = 'Could not load the onboarding checklist.'
const TEMPLATES_FAILED_MESSAGE = 'Could not load the templates.'
const CREATE_SUCCESS_MESSAGE = 'Checklist created.'
const CREATE_FAILED_MESSAGE = 'Could not create the checklist.'
const CHOOSE_TEMPLATE_MESSAGE = 'Choose a template.'
const TOGGLE_FAILED_MESSAGE = 'Could not update the item.'

const CHIP_CLASS = 'rounded-full px-2.5 py-0.5 text-xs font-bold'
const WARNING_CHIP_CLASS = 'bg-warning-soft text-warning'
const SUCCESS_CHIP_CLASS = 'bg-success-soft text-success'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  employeeId: { type: Number, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const checklist = ref(null)
const templates = ref([])
const selectedTemplateId = ref('')
const templateError = ref('')
const isLoading = ref(false)
const isCreating = ref(false)
const busyItemId = ref(null)
let loadRequestId = 0

const toast = useToast()

const itemRows = computed(() => buildChecklistItemRows(checklist.value?.items))
const summaryText = computed(() => buildChecklistSummary(checklist.value))
const hasPending = computed(() => checklist.value?.pending_count > 0)
const canCreate = computed(() => !isLoading.value && checklist.value === null && !props.isReadOnly)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadTemplates() {
  try {
    const templateResponse = await fetchOnboardingTemplates()
    templates.value = templateResponse?.onboarding_templates ?? []
    selectedTemplateId.value = pickDefaultTemplateId(templates.value)
  } catch (error) {
    toastRequestError(error, TEMPLATES_FAILED_MESSAGE)
  }
}

async function loadChecklist() {
  const requestId = ++loadRequestId
  isLoading.value = true
  try {
    const checklistResponse = await fetchEmployeeOnboardingChecklist(props.employeeId)
    if (requestId !== loadRequestId) return
    checklist.value = checklistResponse?.onboarding_checklist ?? null
    if (canCreate.value) loadTemplates()
  } catch (error) {
    if (requestId !== loadRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

function toastStateRefusal(error, fallbackMessage) {
  const routedError = routeValidationError(error, NO_ERROR_KEYS)
  if (routedError.shouldReload) toast.error(routedError.message || fallbackMessage)
  else toastRequestError(error, fallbackMessage)
}

async function createChecklist() {
  if (isCreating.value) return
  const templateId = toRecordId(selectedTemplateId.value)
  templateError.value = templateId === null ? CHOOSE_TEMPLATE_MESSAGE : ''
  if (templateId === null) return
  isCreating.value = true
  try {
    const createResponse = await createEmployeeOnboardingChecklist(props.employeeId, templateId)
    checklist.value = createResponse?.onboarding_checklist ?? null
    toast.success(CREATE_SUCCESS_MESSAGE)
  } catch (error) {
    toastStateRefusal(error, CREATE_FAILED_MESSAGE)
    loadChecklist()
  } finally {
    isCreating.value = false
  }
}

async function toggleItem(itemRow) {
  if (busyItemId.value !== null) return
  busyItemId.value = itemRow.id
  try {
    const itemResponse = await updateOnboardingChecklistItem(itemRow.id, !itemRow.isDone)
    checklist.value = itemResponse?.onboarding_checklist ?? checklist.value
    toast.success(itemRow.isDone ? 'Marked pending.' : 'Marked done.')
  } catch (error) {
    toastStateRefusal(error, TOGGLE_FAILED_MESSAGE)
    loadChecklist()
  } finally {
    busyItemId.value = null
  }
}

onMounted(loadChecklist)
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Onboarding</h2>
      <span v-if="checklist" :class="[CHIP_CLASS, hasPending ? WARNING_CHIP_CLASS : SUCCESS_CHIP_CLASS]">{{ summaryText }}</span>
    </div>

    <SkeletonRegion v-if="isLoading && !checklist">
      <SkeletonItemList :item-count="3" item-class="border-t border-line px-4 py-3" has-sub-line has-trailing />
    </SkeletonRegion>

    <ol v-else-if="checklist">
      <OnboardingChecklistItemRow
        v-for="itemRow in itemRows"
        :key="itemRow.id"
        :item-row="itemRow"
        :is-busy="busyItemId !== null"
        :is-read-only="isReadOnly"
        @toggle="toggleItem(itemRow)"
      />
    </ol>

    <div v-else class="space-y-3 px-4 py-4">
      <p class="text-sm text-ink-muted">{{ NO_CHECKLIST_TEXT }}</p>
      <form v-if="canCreate" novalidate class="flex flex-wrap items-end gap-3" @submit.prevent="createChecklist">
        <div class="sm:w-64">
          <label :for="TEMPLATE_SELECT_ID" class="mb-1 block text-sm font-semibold text-ink">Template</label>
          <select
            :id="TEMPLATE_SELECT_ID"
            v-model="selectedTemplateId"
            :class="INPUT_CLASS"
            :disabled="isCreating"
            :aria-invalid="templateError !== ''"
          >
            <option value="">Choose…</option>
            <option v-for="template in templates" :key="template.id" :value="String(template.id)">
              {{ template.is_default ? `${template.name} (default)` : template.name }}
            </option>
          </select>
          <p v-if="templateError !== ''" class="mt-1 text-xs text-danger">{{ templateError }}</p>
        </div>
        <button type="submit" :class="PRIMARY_BUTTON_CLASS" :disabled="isCreating">
          {{ isCreating ? 'Creating…' : 'Create checklist' }}
        </button>
      </form>
    </div>
  </div>
</template>
