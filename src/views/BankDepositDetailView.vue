<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import { Printer } from '@lucide/vue'
import BankDepositSlipSheet from '@/components/BankDepositSlipSheet.vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import { fetchBankDeposit } from '@/services/bankDepositService.js'
import { BANK_DEPOSITS_ROUTE_NAME } from '@/routeNames.js'
import { buildStatementSchoolName } from '@/utils/assessmentDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

const HTTP_NOT_FOUND = 404
const NOT_FOUND_TEXT = 'This deposit does not exist.'
const LOADING_TEXT = 'Loading…'
const BACK_LABEL = 'Back to deposits'
const LOAD_FAILED_MESSAGE = 'Could not load the deposit.'

const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'

const route = useRoute()
const toast = useToast()

const bankDeposit = ref(null)
const isDepositLoading = ref(false)
const isNotFound = ref(false)
let depositRequestId = 0

const depositId = computed(() => toRecordId(route.params.depositId))
const schoolName = buildStatementSchoolName(import.meta.env.VITE_SCHOOL_NAME)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

async function loadDeposit() {
  const requestId = ++depositRequestId
  bankDeposit.value = null
  isNotFound.value = false
  if (depositId.value === null) {
    isNotFound.value = true
    return
  }
  isDepositLoading.value = true
  try {
    const depositResponse = await fetchBankDeposit(depositId.value)
    if (requestId !== depositRequestId) return
    bankDeposit.value = depositResponse?.bank_deposit ?? null
  } catch (error) {
    if (requestId !== depositRequestId) return
    isNotFound.value = error.response?.status === HTTP_NOT_FOUND
    if (!isNotFound.value) toastRequestError(error, LOAD_FAILED_MESSAGE)
  } finally {
    if (requestId === depositRequestId) isDepositLoading.value = false
  }
}

function printDeposit() {
  window.print()
}

watch(depositId, loadDeposit, { immediate: true })
</script>

<template>
  <p v-if="isDepositLoading" class="text-sm text-ink-muted">{{ LOADING_TEXT }}</p>

  <section v-if="isNotFound" class="rounded-lg border border-line bg-surface px-4 py-12 text-center">
    <p class="text-sm font-bold text-ink">{{ NOT_FOUND_TEXT }}</p>
    <RouterLink :to="{ name: BANK_DEPOSITS_ROUTE_NAME }" :class="LINK_CLASS" class="mt-2 inline-block">{{ BACK_LABEL }}</RouterLink>
  </section>

  <template v-if="bankDeposit">
    <div class="flex flex-wrap items-center justify-between gap-3 print:hidden">
      <RouterLink :to="{ name: BANK_DEPOSITS_ROUTE_NAME }" :class="LINK_CLASS">{{ BACK_LABEL }}</RouterLink>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" @click="printDeposit">
        <Printer :size="16" aria-hidden="true" />
        Print
      </button>
    </div>
    <BankDepositSlipSheet :bank-deposit="bankDeposit" :school-name="schoolName" />
  </template>
</template>
