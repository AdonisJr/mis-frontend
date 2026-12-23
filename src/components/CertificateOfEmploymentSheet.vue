<script setup>
import { computed } from 'vue'
import { buildCertificateBody, buildCertificateIssueText } from '@/utils/certificateOfEmploymentDisplay.js'

const TITLE_TEXT = 'Certificate of Employment'

const props = defineProps({
  certificate: { type: Object, required: true },
  schoolName: { type: String, required: true },
  signatoryLines: { type: Array, default: () => [] },
})

const bodyText = computed(() => buildCertificateBody(props.certificate, props.schoolName))
const issueText = computed(() => buildCertificateIssueText(props.certificate))
const visibleSignatoryLines = computed(() => props.signatoryLines.filter((signatoryLine) => signatoryLine !== ''))
</script>

<template>
  <article class="print-page-statement rounded-lg border border-line bg-surface p-8 print:border-0 print:p-0">
    <header class="text-center">
      <p class="text-sm font-bold uppercase tracking-wider text-ink">{{ schoolName }}</p>
      <h2 class="mt-6 font-display text-lg font-semibold text-ink">{{ TITLE_TEXT }}</h2>
    </header>
    <p class="mt-8 text-sm leading-7 text-ink">{{ bodyText }}</p>
    <p class="mt-4 text-sm text-ink">{{ issueText }}</p>
    <div class="mt-16 w-64 border-t border-ink pt-1 text-sm text-ink">
      <p v-for="(signatoryLine, lineIndex) in visibleSignatoryLines" :key="lineIndex" :class="lineIndex === 0 ? 'font-semibold' : ''">
        {{ signatoryLine }}
      </p>
    </div>
  </article>
</template>
