<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import CurriculumSubjectPicker from '@/components/CurriculumSubjectPicker.vue'
import { addCurriculumEntry } from '@/services/curriculumService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchActiveSubjects } from '@/services/subjectService.js'
import { excludeUsedSubjects, listPickableSubjects } from '@/utils/curriculumForm.js'
import {
  buildAddButtonLabel,
  buildAddEntryPayloads,
  buildAddingLabel,
  buildAddResultText,
  buildSelectionSummary,
  findAddEntriesErrors,
  keepAvailableIds,
  listSubjectIds,
  pickSelectedSubjects,
  sumWeeklyHoursText,
} from '@/utils/curriculumPicker.js'

const ADD_TITLE = 'Add subjects'
const ADD_FORM_ID = 'curriculum-add-form'
const MODAL_SIZE = 'lg'
const HTTP_UNPROCESSABLE_ENTITY = 422
const PERCENT = 100

const ADD_FAILED_MESSAGE = 'Could not add the subjects.'
const LOAD_FAILED_MESSAGE = 'Could not load the subjects.'
const PROGRESS_LABEL = 'Adding subjects'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  gradeLevel: { type: Object, default: null },
  addRule: { type: Object, default: null },
  groupLabel: { type: String, default: '' },
})

// changed: some subjects were added and some failed, so the parent refreshes while the modal stays open
const emit = defineEmits(['close', 'added', 'changed'])

const subjects = ref([])
const selectedIds = ref([])
const searchText = ref('')
const fieldErrors = ref({})
const isLoading = ref(false)
const isSaving = ref(false)
const doneCount = ref(0)
const totalCount = ref(0)
let loadRequestId = 0

const toast = useToast()

const subjectOptions = computed(() =>
  excludeUsedSubjects(listPickableSubjects(subjects.value, props.gradeLevel), props.addRule),
)
const selectedSubjects = computed(() => pickSelectedSubjects(subjectOptions.value, selectedIds.value))
const usedCount = computed(() => props.addRule?.usedSubjectIds?.length ?? 0)
const summaryText = computed(() =>
  buildSelectionSummary(selectedSubjects.value.length, sumWeeklyHoursText(selectedSubjects.value)),
)
const progressPercent = computed(() =>
  totalCount.value === 0 ? 0 : Math.round((doneCount.value / totalCount.value) * PERCENT),
)
const submitLabel = computed(() =>
  isSaving.value ? buildAddingLabel(doneCount.value, totalCount.value) : buildAddButtonLabel(selectedIds.value.length),
)

function isAuthError(error) {
  const status = error?.response?.status
  return status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN
}

function toastRequestError(error, fallbackMessage) {
  // http.js already toasted these (and ended the session on 401)
  if (isAuthError(error)) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetModal() {
  subjects.value = []
  selectedIds.value = []
  searchText.value = ''
  fieldErrors.value = {}
  isSaving.value = false
  doneCount.value = 0
  totalCount.value = 0
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function updateSelectedIds(nextSelectedIds) {
  selectedIds.value = nextSelectedIds
  fieldErrors.value = {}
}

async function loadSubjects() {
  const requestId = ++loadRequestId
  isLoading.value = true
  try {
    const subjectResponse = await fetchActiveSubjects()
    if (requestId !== loadRequestId) return
    subjects.value = subjectResponse?.subjects ?? []
  } catch (error) {
    if (requestId !== loadRequestId) return
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === loadRequestId) isLoading.value = false
  }
}

// one request per subject, in order, so each row keeps its sort order; an auth error stops the rest
async function addEach(chosenSubjects) {
  const payloads = buildAddEntryPayloads(props.addRule, chosenSubjects)
  const failedSubjects = []
  let lastError = null
  for (const [index, payload] of payloads.entries()) {
    if (isAuthError(lastError)) {
      failedSubjects.push(chosenSubjects[index])
      continue
    }
    try {
      await addCurriculumEntry(payload)
    } catch (error) {
      failedSubjects.push(chosenSubjects[index])
      lastError = error
    }
    doneCount.value = index + 1
  }
  return { failedSubjects, lastError }
}

function applyAllFailed(error) {
  const validationErrors = error.response?.data?.errors
  if (error.response?.status === HTTP_UNPROCESSABLE_ENTITY && validationErrors?.subject_id) {
    fieldErrors.value = { subject_ids: validationErrors.subject_id }
  }
  toastRequestError(error, ADD_FAILED_MESSAGE)
}

function finishAdd(addedCount, failedSubjects, lastError) {
  if (failedSubjects.length === 0) {
    toast.success(buildAddResultText(addedCount, failedSubjects))
    emit('added')
    return
  }
  selectedIds.value = listSubjectIds(failedSubjects)
  if (addedCount === 0) return applyAllFailed(lastError)
  toast.warning(buildAddResultText(addedCount, failedSubjects))
  emit('changed')
}

async function submitAdd() {
  if (isSaving.value || isLoading.value || !props.addRule) return
  fieldErrors.value = findAddEntriesErrors(selectedIds.value)
  if (Object.keys(fieldErrors.value).length > 0) return
  const chosenSubjects = selectedSubjects.value
  doneCount.value = 0
  totalCount.value = chosenSubjects.length
  isSaving.value = true
  try {
    const { failedSubjects, lastError } = await addEach(chosenSubjects)
    finishAdd(chosenSubjects.length - failedSubjects.length, failedSubjects, lastError)
  } finally {
    isSaving.value = false
  }
}

watch(subjectOptions, (nextOptions) => {
  selectedIds.value = keepAvailableIds(selectedIds.value, nextOptions)
})

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (!isNowOpen) {
      loadRequestId++
      return
    }
    resetModal()
    loadSubjects()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="ADD_TITLE" :size="MODAL_SIZE" @close="closeModal">
    <form :id="ADD_FORM_ID" novalidate @submit.prevent="submitAdd">
      <CurriculumSubjectPicker
        :subject-options="subjectOptions"
        :selected-ids="selectedIds"
        :search-text="searchText"
        :group-label="groupLabel"
        :used-count="usedCount"
        :field-errors="fieldErrors"
        :is-disabled="isSaving"
        :is-loading="isLoading"
        @update:selected-ids="updateSelectedIds"
        @update:search-text="searchText = $event"
      />
    </form>
    <template #footer>
      <div class="mr-auto flex min-w-0 items-center" aria-live="polite">
        <div
          v-if="isSaving"
          role="progressbar"
          :aria-label="PROGRESS_LABEL"
          aria-valuemin="0"
          :aria-valuemax="totalCount"
          :aria-valuenow="doneCount"
          class="h-1.5 w-32 overflow-hidden rounded-full bg-parchment"
        >
          <div class="h-full rounded-full bg-accent transition-[width]" :style="{ width: `${progressPercent}%` }" />
        </div>
        <p v-else class="text-sm text-ink-muted tabular-nums">{{ summaryText }}</p>
      </div>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isSaving" @click="closeModal">
        Cancel
      </button>
      <button
        type="submit"
        :form="ADD_FORM_ID"
        :class="PRIMARY_BUTTON_CLASS"
        :disabled="isSaving || isLoading || selectedIds.length === 0"
      >
        {{ submitLabel }}
      </button>
    </template>
  </Modal>
</template>
