<script setup>
import { computed } from 'vue'
import { BIR_2316_TITLE, buildBir2316Parties, buildBir2316Sections, buildBir2316Status } from '@/utils/bir2316Layout.js'

const CHIP_CLASS = 'inline-block rounded-full px-2.5 py-0.5 text-xs font-bold'
const PART_TITLE_CLASS = 'border-b border-ink pb-1 text-sm font-bold text-ink'

const props = defineProps({
  employeeRow: { type: Object, required: true },
  employer: { type: Object, default: null },
  year: { type: [Number, String], default: '' },
})

const parties = computed(() => buildBir2316Parties(props.employeeRow, props.employer))
const sections = computed(() => buildBir2316Sections(props.employeeRow))
const status = computed(() => buildBir2316Status(props.employeeRow))
const signatoryName = computed(() => props.employer?.signatory_name ?? '')
const signatoryTitle = computed(() => props.employer?.signatory_title ?? '')
</script>

<template>
  <article class="print-page-statement break-after-page space-y-4 border-b border-line px-4 py-4 last:break-after-auto print:border-0 print:px-0">
    <header class="space-y-2">
      <h2 class="font-display text-base font-semibold text-ink">{{ BIR_2316_TITLE }}</h2>
      <p v-if="year !== ''" class="text-sm text-ink-muted">For the year {{ year }}</p>
      <div v-if="status.chip || status.mweChip" class="flex flex-wrap gap-2">
        <span v-if="status.chip" :class="[CHIP_CLASS, status.chip.colorClass]">{{ status.chip.label }}</span>
        <span v-if="status.mweChip" :class="[CHIP_CLASS, status.mweChip.colorClass]">{{ status.mweChip.label }}</span>
      </div>
      <p v-if="status.note" class="text-sm text-warning print:text-ink">{{ status.note }}</p>
    </header>

    <section v-for="party in parties" :key="party.key" class="break-inside-avoid">
      <h3 :class="PART_TITLE_CLASS">{{ party.title }}</h3>
      <dl class="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div v-for="item in party.items" :key="item.key" class="flex gap-2">
          <dt class="font-semibold text-ink-muted">{{ item.label }}:</dt>
          <dd class="text-ink">{{ item.text }}</dd>
        </div>
      </dl>
    </section>

    <section v-for="section in sections" :key="section.key" class="break-inside-avoid">
      <h3 :class="PART_TITLE_CLASS">{{ section.title }}</h3>
      <dl class="mt-2 text-sm">
        <div v-for="line in section.lines" :key="line.key" class="flex justify-between gap-4 border-b border-line py-1">
          <dt class="text-ink">{{ line.label }}</dt>
          <dd class="tabular-nums text-ink">{{ line.text }}</dd>
        </div>
      </dl>
    </section>

    <footer class="break-inside-avoid pt-8">
      <div class="w-64 border-t border-ink pt-1 text-sm">
        <p class="font-semibold text-ink">{{ signatoryName }}</p>
        <p class="text-ink-muted">{{ signatoryTitle }}</p>
      </div>
    </footer>
  </article>
</template>
