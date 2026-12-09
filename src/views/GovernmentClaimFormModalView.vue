<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import GovernmentEligibleStudentPicker from '@/components/GovernmentEligibleStudentPicker.vue'
import Modal from '@/components/modal/Modal.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  createGovernmentClaim,
  fetchEligibleStudents,
  updateGovernmentClaimLines,
} from '@/services/governmentClaimService.js'
import { useSchoolYearStore } from '@/stores/schoolYearStore.js'
import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { toIsoDate } from '@/utils/enrollmentForm.js'
import { listProgramOptions } from '@/utils/governmentClaimDisplay.js'
import {
  CLAIM_REFERENCE_MAX_LENGTH,
  CLAIM_REMARKS_MAX_LENGTH,
  buildClaimLinesPayload,
  buildClaimPayload,
  buildEligibleRows,
  computeSelectedTotalCents,
  createGovernmentClaimForm,
  findClaimFormErrors,
  findStudentSelectionErrors,
  listEligibleStudentIds,
  mergeEditableStudents,
  toggleAllStudents,
  toggleStudentSelection,
} from '@/utils/governmentClaimForm.js'
import { formatPesoFromCents } from '@/utils/moneyDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'
import { pickDefaultSchoolYearId } from '@/utils/sectionSearch.js'

const FORM_ID = 'government-claim-form'
const NEW_TITLE = 'New government claim'
const HTTP_UNPROCESSABLE_ENTITY = 422
const STATUS_FIELD = 'status'
const STUDENT_IDS_FIELD = 'student_ids'
const SCHOOL_YEAR_LABEL = 'School year'
const PROGRAM_LABEL = 'Program'
const PROGRAM_PLACEHOLDER = 'Choose a program'
const DATE_LABEL = 'Claim date'
const REFERENCE_LABEL = 'Reference no.'
const REMARKS_LABEL = 'Remarks'
const LOAD_FAILED_MESSAGE = 'Could not load the eligible students.'
const SAVE_FAILED_MESSAGE = 'Could not save the claim.'
const LINES_SAVED_MESSAGE = 'Claim lines saved.'
const LABEL_CLASS = 'mb-1 block text-sm font-semibold text-ink'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  isOpen: { type: Boolean, required: true },
  claim: { type: Object, default: null },
  schoolYears: { type: Array, default: () => [] },
  programs: { type: Array, default: () => [] },
})

const emit = defineEmits(['close', 'saved'])

const todayIso = toIsoDate(new Date())

const claimForm = ref(createGovernmentClaimForm(todayIso, null))
const eligibleStudents = ref([])
const fieldErrors = ref({})
const isEligibleLoading = ref(false)
const isSaving = ref(false)
let lastSentStudentIds = []
let eligibleRequestId = 0

const toast = useToast()
const schoolYearStore = useSchoolYearStore()

const isEditMode = computed(() => props.claim !== null)
const modalTitle = computed(() => (isEditMode.value ? `Edit lines · ${props.claim.claim_number}` : NEW_TITLE))
const programOptions = computed(() => listProgramOptions(props.programs, true))
const eligibleRows = computed(() => buildEligibleRows(eligibleStudents.value, claimForm.value.selectedStudentIds))
const selectedCount = computed(() => claimForm.value.selectedStudentIds.length)
const totalText = computed(() =>
  formatPesoFromCents(computeSelectedTotalCents(eligibleStudents.value, claimForm.value.selectedStudentIds)),
)
const isSaveDisabled = computed(
  () => isSaving.value || isEligibleLoading.value || eligibleStudents.value.length === 0,
)
const studentsError = computed(() => getFirstFieldError(fieldErrors.value, STUDENT_IDS_FIELD))
const rowErrors = computed(() => buildRowErrors(fieldErrors.value))

function buildRowErrors(serverErrors) {
  const rowErrorMap = {}
  lastSentStudentIds.forEach((studentId, payloadIndex) => {
    const rowError = getFirstFieldError(serverErrors, `${STUDENT_IDS_FIELD}.${payloadIndex}`)
    if (rowError !== '') rowErrorMap[studentId] = rowError
  })
  return rowErrorMap
}

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function fieldError(fieldKey) {
  return getFirstFieldError(fieldErrors.value, fieldKey)
}

async function loadEligibleStudents(schoolYearId, programId) {
  const requestId = ++eligibleRequestId
  isEligibleLoading.value = true
  try {
    const eligibleResponse = await fetchEligibleStudents({ school_year_id: schoolYearId, discount_type_id: programId })
    if (requestId !== eligibleRequestId) return null
    return eligibleResponse?.eligible_students ?? []
  } catch (error) {
    if (requestId !== eligibleRequestId) return null
    toastRequestError(error, LOAD_FAILED_MESSAGE)
    return []
  } finally {
    if (requestId === eligibleRequestId) isEligibleLoading.value = false
  }
}

async function prefillNewClaim() {
  const { schoolYearId, programId } = claimForm.value
  if (schoolYearId === '' || programId === '') {
    eligibleRequestId += 1
    isEligibleLoading.value = false
    eligibleStudents.value = []
    claimForm.value.selectedStudentIds = []
    return
  }
  const loadedStudents = await loadEligibleStudents(Number(schoolYearId), Number(programId))
  if (loadedStudents === null) return
  eligibleStudents.value = loadedStudents
  claimForm.value.selectedStudentIds = listEligibleStudentIds(loadedStudents)
}

async function prefillEditClaim() {
  const loadedStudents = await loadEligibleStudents(props.claim.school_year.id, props.claim.program.id)
  if (loadedStudents === null) return
  eligibleStudents.value = mergeEditableStudents(props.claim, loadedStudents)
  claimForm.value.selectedStudentIds = props.claim.lines.map((claimLine) => claimLine.student.id)
}

function resetModal() {
  const defaultYearId = pickDefaultSchoolYearId(props.schoolYears, schoolYearStore.activeSchoolYear)
  claimForm.value = createGovernmentClaimForm(todayIso, defaultYearId)
  eligibleStudents.value = []
  fieldErrors.value = {}
  isSaving.value = false
  lastSentStudentIds = []
}

function closeModal() {
  if (isSaving.value) return
  emit('close')
}

function toggleStudent(studentId) {
  claimForm.value.selectedStudentIds = toggleStudentSelection(claimForm.value.selectedStudentIds, studentId)
}

function toggleAll(isSelectingAll) {
  claimForm.value.selectedStudentIds = toggleAllStudents(eligibleStudents.value, isSelectingAll)
}

function findAllErrors() {
  if (isEditMode.value) return findStudentSelectionErrors(claimForm.value.selectedStudentIds)
  return findClaimFormErrors(claimForm.value, todayIso)
}

function applySaveError(error) {
  const serverErrors = error.response?.data?.errors
  const isUnprocessable = error.response?.status === HTTP_UNPROCESSABLE_ENTITY
  if (isUnprocessable && serverErrors?.[STATUS_FIELD]) {
    toast.error(serverErrors[STATUS_FIELD][0])
    emit('saved', null)
    return
  }
  if (isUnprocessable && serverErrors) fieldErrors.value = serverErrors
  toastRequestError(error, SAVE_FAILED_MESSAGE)
}

async function sendSave() {
  if (isEditMode.value) {
    const linesPayload = buildClaimLinesPayload(claimForm.value)
    lastSentStudentIds = linesPayload.student_ids
    const linesResponse = await updateGovernmentClaimLines(props.claim.id, linesPayload)
    toast.success(LINES_SAVED_MESSAGE)
    return linesResponse.government_claim
  }
  const claimPayload = buildClaimPayload(claimForm.value)
  lastSentStudentIds = claimPayload.student_ids
  const claimResponse = await createGovernmentClaim(claimPayload)
  toast.success(`Claim ${claimResponse.government_claim.claim_number} created.`)
  return claimResponse.government_claim
}

async function saveClaim() {
  if (isSaveDisabled.value) return
  fieldErrors.value = findAllErrors()
  if (Object.keys(fieldErrors.value).length > 0) return
  isSaving.value = true
  try {
    emit('saved', await sendSave())
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(
  () => props.isOpen,
  (isNowOpen) => {
    if (!isNowOpen) return
    resetModal()
    if (isEditMode.value) prefillEditClaim()
  },
)

watch(
  () => [claimForm.value.schoolYearId, claimForm.value.programId],
  () => {
    if (props.isOpen && !isEditMode.value) prefillNewClaim()
  },
)
</script>

<template>
  <Modal :is-open="isOpen" :title="modalTitle" size="lg" @close="closeModal">
    <form :id="FORM_ID" novalidate class="space-y-4" @submit.prevent="saveClaim">
      <dl v-if="isEditMode" class="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ SCHOOL_YEAR_LABEL }}</dt>
          <dd class="text-ink">{{ claim.school_year.name }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ PROGRAM_LABEL }}</dt>
          <dd class="text-ink">{{ claim.program.name }}</dd>
        </div>
        <div>
          <dt class="text-xs font-semibold uppercase tracking-wider text-ink-muted">{{ DATE_LABEL }}</dt>
          <dd class="tabular-nums text-ink">{{ formatDisplayDate(claim.claim_date) }}</dd>
        </div>
      </dl>
      <div v-else class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="government-claim-year" :class="LABEL_CLASS">{{ SCHOOL_YEAR_LABEL }}</label>
          <select
            id="government-claim-year"
            v-model="claimForm.schoolYearId"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="fieldError('school_year_id') !== ''"
          >
            <option v-for="schoolYear in schoolYears" :key="schoolYear.id" :value="String(schoolYear.id)">
              {{ schoolYear.name }}
            </option>
          </select>
          <p v-if="fieldError('school_year_id') !== ''" role="alert" class="mt-1 text-xs text-danger">
            {{ fieldError('school_year_id') }}
          </p>
        </div>
        <div>
          <label for="government-claim-program" :class="LABEL_CLASS">{{ PROGRAM_LABEL }}</label>
          <select
            id="government-claim-program"
            v-model="claimForm.programId"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="fieldError('discount_type_id') !== ''"
          >
            <option value="">{{ PROGRAM_PLACEHOLDER }}</option>
            <option v-for="programOption in programOptions" :key="programOption.id" :value="String(programOption.id)">
              {{ programOption.name }}
            </option>
          </select>
          <p v-if="fieldError('discount_type_id') !== ''" role="alert" class="mt-1 text-xs text-danger">
            {{ fieldError('discount_type_id') }}
          </p>
        </div>
        <div>
          <label for="government-claim-date" :class="LABEL_CLASS">{{ DATE_LABEL }}</label>
          <input
            id="government-claim-date"
            v-model="claimForm.claimDate"
            type="date"
            :max="todayIso"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="fieldError('claim_date') !== ''"
          />
          <p v-if="fieldError('claim_date') !== ''" role="alert" class="mt-1 text-xs text-danger">
            {{ fieldError('claim_date') }}
          </p>
        </div>
        <div>
          <label for="government-claim-reference" :class="LABEL_CLASS">{{ REFERENCE_LABEL }}</label>
          <input
            id="government-claim-reference"
            v-model="claimForm.referenceNo"
            type="text"
            autocomplete="off"
            :maxlength="CLAIM_REFERENCE_MAX_LENGTH"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="fieldError('reference_no') !== ''"
          />
          <p v-if="fieldError('reference_no') !== ''" role="alert" class="mt-1 text-xs text-danger">
            {{ fieldError('reference_no') }}
          </p>
        </div>
        <div class="sm:col-span-2">
          <label for="government-claim-remarks" :class="LABEL_CLASS">{{ REMARKS_LABEL }}</label>
          <input
            id="government-claim-remarks"
            v-model="claimForm.remarks"
            type="text"
            autocomplete="off"
            :maxlength="CLAIM_REMARKS_MAX_LENGTH"
            :class="INPUT_CLASS"
            :disabled="isSaving"
            :aria-invalid="fieldError('remarks') !== ''"
          />
          <p v-if="fieldError('remarks') !== ''" role="alert" class="mt-1 text-xs text-danger">
            {{ fieldError('remarks') }}
          </p>
        </div>
      </div>

      <GovernmentEligibleStudentPicker
        :rows="eligibleRows"
        :selected-count="selectedCount"
        :total-text="totalText"
        :is-loading="isEligibleLoading"
        :error-text="studentsError"
        :row-errors="rowErrors"
        @toggle="toggleStudent"
        @toggle-all="toggleAll"
      />
    </form>
    <template #footer>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving" @click="closeModal">Cancel</button>
      <button type="submit" :form="FORM_ID" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaveDisabled">
        <template v-if="isSaving">Saving…</template>
        <template v-else-if="isEditMode">Save lines</template>
        <template v-else>Create claim</template>
      </button>
    </template>
  </Modal>
</template>
