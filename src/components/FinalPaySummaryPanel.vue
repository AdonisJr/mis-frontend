<script setup>
defineProps({
  infoItems: { type: Array, default: () => [] },
  sections: { type: Array, default: () => [] },
  loanNote: { type: String, default: '' },
})

const LOANS_SECTION_KEY = 'loans'
</script>

<template>
  <div class="space-y-4">
    <dl class="grid gap-2 sm:grid-cols-2">
      <div v-for="item in infoItems" :key="item.key" class="flex justify-between gap-3 text-sm">
        <dt class="text-ink-muted">{{ item.label }}</dt>
        <dd class="tabular-nums text-ink">{{ item.text }}</dd>
      </div>
    </dl>
    <section v-for="section in sections" :key="section.key">
      <h3 class="mb-1 text-sm font-bold text-ink">{{ section.title }}</h3>
      <div class="overflow-x-auto rounded-md border border-line">
        <table class="w-full text-left text-sm">
          <tbody>
            <tr v-for="row in section.rows" :key="row.key" class="border-t border-line first:border-t-0">
              <td class="px-3 py-1.5">
                <span class="block text-ink">{{ row.name }}</span>
                <span v-if="row.detail" class="block text-xs text-ink-muted tabular-nums">{{ row.detail }}</span>
              </td>
              <td class="whitespace-nowrap px-3 py-1.5 text-right tabular-nums text-ink">{{ row.amountText }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-if="section.key === LOANS_SECTION_KEY && loanNote" class="mt-1 text-xs text-ink-muted">{{ loanNote }}</p>
    </section>
  </div>
</template>
