<script setup>
import PayrollFlagChips from '@/components/PayrollFlagChips.vue'

const NET_PAY_LABEL = 'Net pay'

defineProps({
  infoItems: { type: Array, default: () => [] },
  sections: { type: Array, default: () => [] },
  netText: { type: String, default: '' },
  flagChips: { type: Array, default: () => [] },
})
</script>

<template>
  <div class="space-y-4">
    <dl class="grid gap-2 sm:grid-cols-2">
      <div v-for="item in infoItems" :key="item.key" class="flex justify-between gap-3 text-sm">
        <dt class="text-ink-muted">{{ item.label }}</dt>
        <dd class="tabular-nums text-ink">{{ item.text }}</dd>
      </div>
    </dl>
    <PayrollFlagChips :chips="flagChips" />
    <section v-for="section in sections" :key="section.key">
      <h3 class="mb-1 text-sm font-bold text-ink">{{ section.title }}</h3>
      <div class="overflow-x-auto rounded-md border border-line">
        <table class="w-full text-left text-sm">
          <tbody>
            <tr v-for="row in section.rows" :key="row.key" class="border-t border-line first:border-t-0">
              <td class="px-3 py-1.5">
                <span class="block text-ink">{{ row.name }}</span>
                <span v-if="row.detailText" class="block text-xs text-ink-muted tabular-nums">{{ row.detailText }}</span>
                <span v-if="row.deferredText" class="block text-xs text-warning">{{ row.deferredText }}</span>
              </td>
              <td class="whitespace-nowrap px-3 py-1.5 text-right tabular-nums text-ink">{{ row.amountText }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <div class="flex justify-between gap-3 border-t border-line pt-2 text-sm font-bold text-ink">
      <span>{{ NET_PAY_LABEL }}</span>
      <span class="tabular-nums">{{ netText }}</span>
    </div>
  </div>
</template>
