<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { ArrowRightLeft, UserPlus } from '@lucide/vue'
import { APPLICANT_DETAIL_ROUTE_NAME, EMPLOYEE_DETAIL_ROUTE_NAME } from '@/routeNames.js'
import { formatTimestampDate } from '@/utils/assessmentDisplay.js'
import { formatApplicantName } from '@/utils/applicantDisplay.js'

const LINK_CLASS =
  'text-sm font-semibold text-accent hover:underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 text-xs font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  application: { type: Object, required: true },
  moveTargetCount: { type: Number, default: 0 },
  canHire: { type: Boolean, default: false },
  isBusy: { type: Boolean, default: false },
})

const emit = defineEmits(['move', 'hire'])

const applicantName = computed(() => formatApplicantName(props.application.applicant))
const appliedText = computed(() => `Applied ${formatTimestampDate(props.application.created_at)}`)
const applicantLink = computed(() => ({
  name: APPLICANT_DETAIL_ROUTE_NAME,
  params: { applicantId: String(props.application.applicant.id) },
}))
const employeeLink = computed(() => ({
  name: EMPLOYEE_DETAIL_ROUTE_NAME,
  params: { employeeId: String(props.application.hired_employee?.id) },
}))
</script>

<template>
  <article class="space-y-2 rounded-md border border-line bg-page p-2.5">
    <RouterLink :to="applicantLink" :class="LINK_CLASS">{{ applicantName }}</RouterLink>
    <p class="text-xs text-ink-muted">{{ appliedText }}</p>
    <p v-if="application.hired_employee" class="text-xs text-ink-muted">
      Employee
      <RouterLink :to="employeeLink" :class="LINK_CLASS" class="font-mono text-xs">{{ application.hired_employee.employee_no }}</RouterLink>
    </p>
    <div v-if="moveTargetCount > 0 || canHire" class="flex flex-wrap gap-2">
      <button v-if="moveTargetCount > 0" type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isBusy" @click="emit('move')">
        <ArrowRightLeft :size="14" aria-hidden="true" />
        Move to…
      </button>
      <button v-if="canHire" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy" @click="emit('hire')">
        <UserPlus :size="14" aria-hidden="true" />
        Hire
      </button>
    </div>
  </article>
</template>
