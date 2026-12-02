<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import TabList from '@/components/TabList.vue'
import ParentLinkFields from '@/components/ParentLinkFields.vue'
import ParentPasswordRevealModalView from '@/views/ParentPasswordRevealModalView.vue'
import { createParent, fetchParents, linkStudentParent } from '@/services/parentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { buildParentSlipRow } from '@/utils/parentDisplay.js'
import {
  ALREADY_LINKED_MESSAGE,
  PARENT_LINK_MODE_EXISTING,
  PARENT_LINK_MODE_NEW,
  buildCreateParentPayload,
  buildParentFormFromGuardian,
  createEmptyParentLinkForm,
  findMobileNumberError,
  findParentLinkFormErrors,
  isParentAlreadyLinked,
  normalizeMobileNumber,
  pickParentByMobileNumber,
} from '@/utils/parentForm.js'
import { buildParentListParams } from '@/utils/parentSearch.js'
import { FIRST_PAGE } from '@/utils/studentSearch.js'

const HTTP_NOT_FOUND = 404
const HTTP_UNPROCESSABLE = 422
const FORM_ID = 'parent-link-form'
const MODAL_TITLE = 'Link parent'
const LINK_MODE_TABS = Object.freeze([
  Object.freeze({ key: PARENT_LINK_MODE_EXISTING, label: 'Existing parent' }),
  Object.freeze({ key: PARENT_LINK_MODE_NEW, label: 'New parent' }),
])
const SEARCH_FAILED_MESSAGE = 'Could not search parents.'
const LINK_FAILED_MESSAGE = 'Could not link the parent.'
const CHECK_FIELDS_MESSAGE = 'Check the highlighted fields.'
const LINKED_MESSAGE = 'Parent linked.'
const CREATED_MESSAGE = 'Parent account created and linked.'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  student: { type: Object, default: null },
  linkedParents: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'linked'])

const linkMode = ref(PARENT_LINK_MODE_EXISTING)
const formValues = ref(createEmptyParentLinkForm())
const fieldErrors = ref({})
const foundParent = ref(null)
const hasSearched = ref(false)
const isSearching = ref(false)
const isSaving = ref(false)
const isPrefilled = ref(false)
const revealedSlipRow = ref(null)
let findRequestId = 0

const toast = useToast()

const isFormOpen = computed(() => props.student !== null && revealedSlipRow.value === null)
const isBusy = computed(() => isSaving.value || isSearching.value)
const studentName = computed(() => formatEnrollmentStudentName(props.student))
const submitLabel = computed(() => {
  if (isSaving.value) return 'Saving…'
  return linkMode.value === PARENT_LINK_MODE_EXISTING ? 'Link' : 'Create and link'
})

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function resetState() {
  findRequestId += 1
  linkMode.value = PARENT_LINK_MODE_EXISTING
  formValues.value = buildParentFormFromGuardian(props.student)
  fieldErrors.value = {}
  foundParent.value = null
  hasSearched.value = false
  isSearching.value = false
  isSaving.value = false
  revealedSlipRow.value = null
  isPrefilled.value = Object.values(formValues.value).some((fieldValue) => fieldValue !== '')
}

function updateFormValues(nextFormValues) {
  formValues.value = nextFormValues
  if (foundParent.value === null) return
  if (normalizeMobileNumber(nextFormValues.mobile_number) === foundParent.value.mobile_number) return
  foundParent.value = null
  hasSearched.value = false
}

function changeLinkMode(nextMode) {
  if (isBusy.value) return
  linkMode.value = nextMode
  fieldErrors.value = {}
}

async function findParent() {
  if (isBusy.value) return
  const mobileError = findMobileNumberError(formValues.value.mobile_number)
  if (mobileError !== '') {
    fieldErrors.value = { mobile_number: [mobileError] }
    return
  }
  fieldErrors.value = {}
  const requestId = ++findRequestId
  const mobileNumber = normalizeMobileNumber(formValues.value.mobile_number)
  isSearching.value = true
  try {
    const listResponse = await fetchParents(buildParentListParams({ search: mobileNumber, status: '', page: FIRST_PAGE }))
    if (requestId !== findRequestId) return
    foundParent.value = pickParentByMobileNumber(listResponse.parents, mobileNumber)
    hasSearched.value = true
  } catch (error) {
    if (requestId !== findRequestId) return
    toastRequestError(error, SEARCH_FAILED_MESSAGE)
  } finally {
    if (requestId === findRequestId) isSearching.value = false
  }
}

function applySaveError(error) {
  const status = error.response?.status
  const serverErrors = error.response?.data?.errors
  if (status === HTTP_UNPROCESSABLE && serverErrors) fieldErrors.value = serverErrors
  if (status === HTTP_NOT_FOUND) emit('close')
  emit('linked')
  toastRequestError(error, LINK_FAILED_MESSAGE)
}

async function runSave(saveRequest) {
  isSaving.value = true
  try {
    await saveRequest()
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

async function linkExistingParent() {
  const linkPayload = { mobile_number: foundParent.value.mobile_number, relationship: formValues.value.relationship }
  await linkStudentParent(props.student.id, linkPayload)
  toast.success(LINKED_MESSAGE)
  emit('linked')
  emit('close')
}

async function createAndLinkParent() {
  const createResponse = await createParent(buildCreateParentPayload(formValues.value, props.student.id))
  toast.success(CREATED_MESSAGE)
  emit('linked')
  revealedSlipRow.value = buildParentSlipRow(createResponse.parent, createResponse.temporary_password)
  if (revealedSlipRow.value === null) emit('close')
}

function validateForm() {
  fieldErrors.value = findParentLinkFormErrors(formValues.value, linkMode.value)
  if (Object.keys(fieldErrors.value).length === 0) return true
  toast.error(CHECK_FIELDS_MESSAGE)
  return false
}

function submitLinkForm() {
  if (isBusy.value) return
  const isExistingMode = linkMode.value === PARENT_LINK_MODE_EXISTING
  if (isExistingMode && foundParent.value === null) return findParent()
  if (!validateForm()) return
  if (!isExistingMode) return runSave(createAndLinkParent)
  if (isParentAlreadyLinked(props.linkedParents, foundParent.value.id)) {
    fieldErrors.value = { mobile_number: [ALREADY_LINKED_MESSAGE] }
    return
  }
  return runSave(linkExistingParent)
}

function closeForm() {
  if (isBusy.value) return
  emit('close')
}

function closeReveal() {
  revealedSlipRow.value = null
  emit('close')
}

watch(
  () => props.student?.id,
  (studentId) => {
    if (studentId === undefined) return
    resetState()
  },
  { immediate: true },
)
</script>

<template>
  <Modal :is-open="isFormOpen" :title="MODAL_TITLE" @close="closeForm">
    <div class="flex flex-col gap-3">
      <p class="text-sm font-bold text-ink">{{ studentName }}</p>
      <TabList :tabs="LINK_MODE_TABS" :model-value="linkMode" id-prefix="parent-link" @update:model-value="changeLinkMode" />
      <div :id="`parent-link-panel-${linkMode}`" role="tabpanel" :aria-labelledby="`parent-link-tab-${linkMode}`">
      <form :id="FORM_ID" novalidate @submit.prevent="submitLinkForm">
        <ParentLinkFields
          :model-value="formValues"
          :link-mode="linkMode"
          :field-errors="fieldErrors"
          :found-parent="foundParent"
          :has-searched="hasSearched"
          :is-prefilled="isPrefilled"
          :is-disabled="isSaving"
          :is-searching="isSearching"
          @update:model-value="updateFormValues"
          @find="findParent"
        />
      </form>
      </div>
    </div>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="closeForm">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy">{{ submitLabel }}</button>
    </template>
  </Modal>

  <ParentPasswordRevealModalView :slip-row="revealedSlipRow" @close="closeReveal" />
</template>
