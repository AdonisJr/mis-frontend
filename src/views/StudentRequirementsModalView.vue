<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import IncompleteRequirementsBadge from '@/components/IncompleteRequirementsBadge.vue'
import StudentRequirementItem from '@/components/StudentRequirementItem.vue'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  deleteStudentRequirementFile,
  fetchStudentRequirementFile,
  fetchStudentRequirements,
  updateStudentRequirement,
  uploadStudentRequirementFile,
} from '@/services/studentRequirementService.js'
import { formatEnrollmentStudentName, NOT_ENROLLED_LABEL } from '@/utils/enrollmentDisplay.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import {
  FILE_OPEN_NAVIGATE,
  FILE_URL_REVOKE_DELAY_MS,
  planFileOpen,
} from '@/utils/requirementFileView.js'
import { formatAdmissionType } from '@/utils/studentRequirementDisplay.js'
import {
  buildRequirementItemPayload,
  createRequirementItemForm,
  findRequirementFileError,
  findRequirementItemErrors,
  readRequirementFieldErrors,
} from '@/utils/studentRequirementForm.js'
import SkeletonBlock from '@/components/SkeletonBlock.vue'
import SkeletonFormFields from '@/components/SkeletonFormFields.vue'
import SkeletonRegion from '@/components/SkeletonRegion.vue'
import { buildSkeletonKeys } from '@/utils/skeletonLayout.js'

const TITLE_PREFIX = 'Requirements — '
const EMPTY_TEXT = 'No requirements apply to this student.'
const SKELETON_ITEM_KEYS = buildSkeletonKeys(3)
const SKELETON_ITEM_CLASS = 'space-y-3 border-t border-line px-4 py-3 first:border-t-0'
const REMOVE_TITLE = 'Remove file'
const REMOVE_MESSAGE = 'Remove the attached file?'
const REMOVE_CONFIRM_LABEL = 'Remove'
const VIEWER_TARGET = '_blank'
const BLANK_PAGE = ''
const DOWNLOAD_FALLBACK_NAME = 'requirement'

const LOAD_FAILED_MESSAGE = 'Could not load the requirements.'
const SAVE_FAILED_MESSAGE = 'Could not save the requirement.'
const UPLOAD_FAILED_MESSAGE = 'Could not upload the file.'
const REMOVE_FAILED_MESSAGE = 'Could not remove the file.'
const FILE_VIEW_FAILED_MESSAGE = 'Could not open the file.'
const SAVED_MESSAGE = 'Requirement saved.'
const UPLOADED_MESSAGE = 'File attached.'
const REMOVED_MESSAGE = 'File removed.'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  student: { type: Object, default: null },
})

const emit = defineEmits(['close', 'changed'])

const requirements = ref([])
const incompleteCount = ref(0)
const checklistStudent = ref(null)
const itemForms = ref({})
const itemErrors = ref({})
const todayIso = ref('')
const isLoading = ref(false)
const hasLoadFailed = ref(false)
const busyRequirementTypeId = ref(null)
const removingItem = ref(null)
const objectUrlTimers = new Map()
let studentRequestId = 0

const toast = useToast()

const isPanelOpen = computed(() => props.student !== null && removingItem.value === null)
const panelTitle = computed(() => TITLE_PREFIX + formatEnrollmentStudentName(props.student))
const isBusy = computed(() => busyRequirementTypeId.value !== null)
const gradeLevelText = computed(() => checklistStudent.value?.grade_level?.name ?? NOT_ENROLLED_LABEL)
const admissionText = computed(() => formatAdmissionType(checklistStudent.value?.admission_type))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function getTypeId(requirementItem) {
  return requirementItem.requirement_type.id
}

function buildRequirementRef(requirementItem) {
  return { studentId: props.student.id, requirementTypeId: getTypeId(requirementItem) }
}

function setItemErrors(requirementItem, fieldErrors) {
  itemErrors.value = { ...itemErrors.value, [getTypeId(requirementItem)]: fieldErrors }
}

function resetItemForm(requirementItem) {
  const itemForm = createRequirementItemForm(requirementItem, todayIso.value)
  itemForms.value = { ...itemForms.value, [getTypeId(requirementItem)]: itemForm }
}

function updateItemForm(requirementItem, nextItemForm) {
  itemForms.value = { ...itemForms.value, [getTypeId(requirementItem)]: nextItemForm }
}

function applyChecklist(checklistResponse) {
  todayIso.value = toIsoDate(new Date())
  requirements.value = checklistResponse?.requirements ?? []
  incompleteCount.value = checklistResponse?.incomplete_requirements_count ?? 0
  checklistStudent.value = checklistResponse?.student ?? null
  itemErrors.value = {}
  itemForms.value = {}
  requirements.value.forEach(resetItemForm)
}

async function loadChecklist() {
  const requestId = ++studentRequestId
  hasLoadFailed.value = false
  isLoading.value = true
  try {
    const checklistResponse = await fetchStudentRequirements(props.student.id)
    if (requestId !== studentRequestId) return
    applyChecklist(checklistResponse)
  } catch (error) {
    if (requestId !== studentRequestId) return
    hasLoadFailed.value = true
    toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === studentRequestId) isLoading.value = false
  }
}

function applyItemResponse(itemResponse) {
  const savedItem = itemResponse.requirement
  const savedTypeId = getTypeId(savedItem)
  requirements.value = requirements.value.map((current) => (getTypeId(current) === savedTypeId ? savedItem : current))
  itemErrors.value = { ...itemErrors.value, [savedTypeId]: {} }
  incompleteCount.value = itemResponse.incomplete_requirements_count
  emit('changed')
}

function applyItemError(requirementItem, error) {
  const fieldErrors = readRequirementFieldErrors(error)
  if (fieldErrors !== null) setItemErrors(requirementItem, fieldErrors)
  // not applicable (422 message only) or gone (404): the list on screen is out of date
  if (fieldErrors === null) loadChecklist()
}

// writeAction = { send, failedMessage }; one checklist write at a time,
// resolves the server response, or null when nothing was saved
async function runItemWrite(requirementItem, writeAction) {
  if (isBusy.value) return null
  const requestId = studentRequestId
  busyRequirementTypeId.value = getTypeId(requirementItem)
  try {
    const itemResponse = await writeAction.send()
    if (requestId !== studentRequestId) return null
    applyItemResponse(itemResponse)
    return itemResponse
  } catch (error) {
    if (requestId !== studentRequestId) return null
    applyItemError(requirementItem, error)
    toastRequestError(error, writeAction.failedMessage)
    return null
  } finally {
    if (requestId === studentRequestId) busyRequirementTypeId.value = null
  }
}

async function saveRequirementItem(requirementItem) {
  const itemForm = itemForms.value[getTypeId(requirementItem)]
  const formErrors = findRequirementItemErrors(itemForm, todayIso.value)
  setItemErrors(requirementItem, formErrors)
  if (Object.keys(formErrors).length > 0) return
  const writeAction = {
    send: () => updateStudentRequirement(buildRequirementRef(requirementItem), buildRequirementItemPayload(itemForm)),
    failedMessage: SAVE_FAILED_MESSAGE,
  }
  const itemResponse = await runItemWrite(requirementItem, writeAction)
  if (itemResponse === null) return
  resetItemForm(itemResponse.requirement)
  toast.success(SAVED_MESSAGE)
}

async function uploadRequirementFile(requirementItem, requirementFile) {
  const fileError = findRequirementFileError(requirementFile)
  setItemErrors(requirementItem, fileError === '' ? {} : { file: [fileError] })
  if (fileError !== '') return
  const writeAction = {
    send: () => uploadStudentRequirementFile(buildRequirementRef(requirementItem), requirementFile),
    failedMessage: UPLOAD_FAILED_MESSAGE,
  }
  const itemResponse = await runItemWrite(requirementItem, writeAction)
  if (itemResponse !== null) toast.success(UPLOADED_MESSAGE)
}

function requestRemoveFile(requirementItem) {
  removingItem.value = requirementItem
}

function cancelRemoveFile() {
  if (isBusy.value) return
  removingItem.value = null
}

async function confirmRemoveFile() {
  const requirementItem = removingItem.value
  if (requirementItem === null || isBusy.value) return
  const writeAction = {
    send: () => deleteStudentRequirementFile(buildRequirementRef(requirementItem)),
    failedMessage: REMOVE_FAILED_MESSAGE,
  }
  const itemResponse = await runItemWrite(requirementItem, writeAction)
  removingItem.value = null
  if (itemResponse !== null) toast.success(REMOVED_MESSAGE)
}

function revokeObjectUrl(objectUrl) {
  clearTimeout(objectUrlTimers.get(objectUrl))
  objectUrlTimers.delete(objectUrl)
  URL.revokeObjectURL(objectUrl)
}

function trackObjectUrl(objectUrl) {
  const revokeTimer = setTimeout(() => revokeObjectUrl(objectUrl), FILE_URL_REVOKE_DELAY_MS)
  objectUrlTimers.set(objectUrl, revokeTimer)
}

function revokeObjectUrls() {
  Array.from(objectUrlTimers.keys()).forEach(revokeObjectUrl)
}

function downloadObjectUrl(objectUrl, fileName) {
  const downloadLink = document.createElement('a')
  downloadLink.href = objectUrl
  downloadLink.download = fileName ?? DOWNLOAD_FALLBACK_NAME
  document.body.appendChild(downloadLink)
  downloadLink.click()
  downloadLink.remove()
}

function openFileBlob(viewerTab, requirementItem, fileBlob) {
  const objectUrl = URL.createObjectURL(fileBlob)
  trackObjectUrl(objectUrl)
  const viewerOpened = viewerTab !== null && !viewerTab.closed
  if (planFileOpen({ viewerOpened }) === FILE_OPEN_NAVIGATE) {
    viewerTab.location.href = objectUrl
    return
  }
  downloadObjectUrl(objectUrl, requirementItem.file?.name)
}

async function viewRequirementFile(requirementItem) {
  if (isBusy.value) return
  // the tab opens inside the click, before any await, so the popup blocker allows it
  const viewerTab = window.open(BLANK_PAGE, VIEWER_TARGET)
  const requestId = studentRequestId
  busyRequirementTypeId.value = getTypeId(requirementItem)
  try {
    const fileBlob = await fetchStudentRequirementFile(buildRequirementRef(requirementItem))
    if (requestId !== studentRequestId) return viewerTab?.close()
    openFileBlob(viewerTab, requirementItem, fileBlob)
  } catch {
    viewerTab?.close()
    if (requestId !== studentRequestId) return
    toast.error(FILE_VIEW_FAILED_MESSAGE)
    loadChecklist()
  } finally {
    if (requestId === studentRequestId) busyRequirementTypeId.value = null
  }
}

function closePanel() {
  emit('close')
}

watch(
  () => props.student?.id,
  (studentId) => {
    studentRequestId += 1
    requirements.value = []
    itemForms.value = {}
    itemErrors.value = {}
    checklistStudent.value = null
    incompleteCount.value = 0
    busyRequirementTypeId.value = null
    removingItem.value = null
    hasLoadFailed.value = false
    isLoading.value = false
    revokeObjectUrls()
    if (studentId === undefined) return
    loadChecklist()
  },
  { immediate: true },
)

onBeforeUnmount(revokeObjectUrls)
</script>

<template>
  <Modal :is-open="isPanelOpen" :title="panelTitle" size="lg" @close="closePanel">
    <div class="flex flex-wrap items-center gap-2 text-sm text-ink">
      <span>Admission: <span class="font-semibold">{{ admissionText }}</span></span>
      <span aria-hidden="true">·</span>
      <span>{{ gradeLevelText }}</span>
      <IncompleteRequirementsBadge :count="incompleteCount" />
    </div>
    <SkeletonRegion v-if="isLoading" class="mt-3">
      <div class="rounded-lg border border-line">
        <div v-for="itemKey in SKELETON_ITEM_KEYS" :key="itemKey" :class="SKELETON_ITEM_CLASS">
          <div class="flex h-5 items-center gap-2">
            <SkeletonBlock width-class="w-40" />
            <SkeletonBlock width-class="w-12" height-class="h-3" />
            <SkeletonBlock width-class="w-16" height-class="h-5" radius-class="rounded-full" />
            <SkeletonBlock width-class="w-16" height-class="h-5" radius-class="rounded-full" />
          </div>
          <SkeletonFormFields :field-count="2" grid-class="grid gap-3 sm:grid-cols-2" />
        </div>
      </div>
    </SkeletonRegion>
    <p v-else-if="hasLoadFailed" class="mt-3 text-sm text-danger">{{ LOAD_FAILED_MESSAGE }}</p>
    <p v-else-if="requirements.length === 0" class="mt-3 text-sm text-ink-muted">{{ EMPTY_TEXT }}</p>
    <ul v-else class="mt-3 rounded-lg border border-line">
      <StudentRequirementItem
        v-for="requirementItem in requirements"
        :key="requirementItem.requirement_type.id"
        :requirement-item="requirementItem"
        :item-form="itemForms[requirementItem.requirement_type.id]"
        :field-errors="itemErrors[requirementItem.requirement_type.id] ?? {}"
        :is-disabled="isBusy"
        :today-iso="todayIso"
        @update:item-form="updateItemForm(requirementItem, $event)"
        @save="saveRequirementItem(requirementItem)"
        @pick-file="uploadRequirementFile(requirementItem, $event)"
        @remove-file="requestRemoveFile(requirementItem)"
        @view-file="viewRequirementFile(requirementItem)"
      />
    </ul>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="closePanel">Close</button>
    </template>
  </Modal>

  <ConfirmDialog
    :is-open="removingItem !== null"
    :title="REMOVE_TITLE"
    :message="REMOVE_MESSAGE"
    :confirm-label="REMOVE_CONFIRM_LABEL"
    is-destructive
    :is-loading="isBusy"
    @confirm="confirmRemoveFile"
    @cancel="cancelRemoveFile"
  />
</template>
