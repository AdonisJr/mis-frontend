<script setup>
import { NOT_COUNTED_CAPTION } from '@/utils/closeoutDisplay.js'

const METHOD_HEADER = 'Method'
const COUNT_HEADER = 'Payments'
const TOTAL_HEADER = 'Expected'
const NOW_COUNT_HEADER = 'Payments now'
const NOW_TOTAL_HEADER = 'Now'
const HEADER_CLASS = 'px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'

defineProps({
  rows: { type: Array, required: true },
  hasNowColumns: { type: Boolean, default: false },
})
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead class="bg-parchment">
        <tr>
          <th scope="col" :class="HEADER_CLASS">{{ METHOD_HEADER }}</th>
          <th scope="col" :class="[HEADER_CLASS, 'text-right']">{{ COUNT_HEADER }}</th>
          <th scope="col" :class="[HEADER_CLASS, 'text-right']">{{ TOTAL_HEADER }}</th>
          <template v-if="hasNowColumns">
            <th scope="col" :class="[HEADER_CLASS, 'text-right']">{{ NOW_COUNT_HEADER }}</th>
            <th scope="col" :class="[HEADER_CLASS, 'text-right']">{{ NOW_TOTAL_HEADER }}</th>
          </template>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in rows" :key="row.key" class="border-t border-line">
          <th scope="row" class="px-4 py-2 text-left font-semibold text-ink">
            {{ row.label }}
            <span v-if="!row.isCounted" class="ml-1 text-xs font-normal text-ink-muted">{{ NOT_COUNTED_CAPTION }}</span>
          </th>
          <td class="px-4 py-2 text-right tabular-nums text-ink">{{ row.count }}</td>
          <td class="px-4 py-2 text-right tabular-nums text-ink">{{ row.totalText }}</td>
          <template v-if="hasNowColumns">
            <td class="px-4 py-2 text-right tabular-nums text-ink">{{ row.nowCount }}</td>
            <td class="px-4 py-2 text-right tabular-nums text-ink">{{ row.nowTotalText }}</td>
          </template>
        </tr>
      </tbody>
    </table>
  </div>
</template>
