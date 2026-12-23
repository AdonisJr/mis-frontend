<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Printer } from '@lucide/vue'
import CertificateOfEmploymentSheet from '@/components/CertificateOfEmploymentSheet.vue'
import { EMPLOYEES_ROUTE_NAME, EMPLOYEE_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchCertificateOfEmployment } from '@/services/yearEndPayrollService.js'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'
import {
  SIGNATORY_NAME_MAX_LENGTH,
  SIGNATORY_TITLE_MAX_LENGTH,
  buildSignatoryLines,
} from '@/utils/certificateOfEmploymentDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

const HTTP_NOT_FOUND = 404
const NOT_FOUND_TEXT = 'This employee does not exist.'
const BACK_LABEL = 'Back to employee'
const EMPLOYEES_LABEL = 'Back to employees'
const PRINT_LABEL = 'Print'
const NAME_ID = 'certificate-signatory-name'
const TITLE_ID = 'certificate-signatory-title'
const LOAD_FAILED_MESSAGE = 'Could not load the certificate of employment.'
const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const route = useRoute()
const toast = useToast()

const certificate = ref(null)
const signatoryForm = ref({ name: '', title: '' })
const isLoading = ref(false)
const isNotFound = ref(false)
let certificateRequestId = 0

const employeeId = computed(() => toRecordId(route.params.employeeId))
const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)
const signatoryLines = computed(() => buildSignatoryLines(signatoryForm.value))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadCertificate() {
  const requestId = ++certificateRequestId
  certificate.value = null
  isNotFound.value = false
  if (employeeId.value === null) {
    isNotFound.value = true
    return
  }
  isLoading.value = true
  try {
    const certificateResponse = await fetchCertificateOfEmployment(employeeId.value)
    if (requestId !== certificateRequestId) return
    certificate.value = certificateResponse?.certificate_of_employment ?? null
  } catch (error) {
    if (requestId !== certificateRequestId) return
    isNotFound.value = error.response?.status === HTTP_NOT_FOUND
    if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === certificateRequestId) isLoading.value = false
  }
}

function printCertificate() {
  window.print()
}

watch(employeeId, loadCertificate, { immediate: true })
</script>

<template>
  <section v-if="isNotFound" class="rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ NOT_FOUND_TEXT }}</p>
    <RouterLink :to="{ name: EMPLOYEES_ROUTE_NAME }" :class="LINK_CLASS" class="mt-2 inline-block">{{ EMPLOYEES_LABEL }}</RouterLink>
  </section>

  <div v-else class="space-y-4">
    <div class="space-y-3 print:hidden">
      <RouterLink :to="{ name: EMPLOYEE_DETAIL_ROUTE_NAME, params: { employeeId: String(employeeId) } }" :class="LINK_CLASS" class="inline-block">
        {{ BACK_LABEL }}
      </RouterLink>
      <div class="grid gap-3 rounded-lg border border-line bg-surface px-4 py-3 sm:grid-cols-3">
        <div>
          <label :for="NAME_ID" class="mb-1 block text-sm font-semibold text-ink">Signatory name</label>
          <input :id="NAME_ID" v-model="signatoryForm.name" type="text" :maxlength="SIGNATORY_NAME_MAX_LENGTH" :class="INPUT_CLASS" />
        </div>
        <div>
          <label :for="TITLE_ID" class="mb-1 block text-sm font-semibold text-ink">Signatory title</label>
          <input :id="TITLE_ID" v-model="signatoryForm.title" type="text" :maxlength="SIGNATORY_TITLE_MAX_LENGTH" :class="INPUT_CLASS" />
        </div>
        <div class="flex items-end">
          <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isLoading || certificate === null" @click="printCertificate">
            <Printer :size="16" aria-hidden="true" />
            {{ PRINT_LABEL }}
          </button>
        </div>
      </div>
    </div>
    <CertificateOfEmploymentSheet v-if="certificate" :certificate="certificate" :school-name="schoolName" :signatory-lines="signatoryLines" />
  </div>
</template>
