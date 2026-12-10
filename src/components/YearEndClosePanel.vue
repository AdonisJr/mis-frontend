<script setup>
import { RouterLink } from 'vue-router'
import DataTable from '@/components/DataTable.vue'
import { JOURNAL_ENTRY_DETAIL_ROUTE_NAME, POSTING_SETTINGS_ROUTE_NAME } from '@/routeNames.js'
import { CLOSING_PREVIEW_COLUMNS } from '@/utils/yearEndCloseDisplay.js'

const ROW_KEY = 'key'
const PREVIEW_EMPTY_TEXT = 'No revenue or expense balances to close.'
const MAPPING_MISSING_TEXT = 'Map the Retained earnings posting purpose first.'
const MAPPING_LINK_LABEL = 'Open posting settings'
const PREPARE_LABEL = 'Prepare year-end close'
const POST_LABEL = 'Post year-end close'
const UNDO_LABEL = 'Undo year-end close'
const CHIP_CLASS = 'inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold'
const LINK_CLASS = 'font-semibold text-accent underline focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const BUTTON_BASE_CLASS =
  'inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold text-on-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const PRIMARY_BUTTON_CLASS = `${BUTTON_BASE_CLASS} bg-accent hover:bg-accent/90`
const DESTRUCTIVE_BUTTON_CLASS = `${BUTTON_BASE_CLASS} bg-danger hover:bg-danger/90`

defineProps({
  year: { type: Number, default: null },
  stateText: { type: String, default: '' },
  statusChip: { type: Object, default: null },
  summaryItems: { type: Array, default: () => [] },
  preview: { type: Object, default: null },
  actions: { type: Object, required: true },
  isBusy: { type: Boolean, default: false },
})

const emit = defineEmits(['prepare', 'post', 'undo'])
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Year-end close {{ year }}</h2>
      <span v-if="statusChip" :class="[CHIP_CLASS, statusChip.colorClass]">{{ statusChip.label }}</span>
    </div>
    <div class="space-y-4 px-4 py-3 text-sm">
      <p v-if="stateText" class="text-ink-muted">{{ stateText }}</p>
      <dl v-if="summaryItems.length > 0" class="grid gap-x-4 gap-y-1 sm:grid-cols-[max-content_1fr]">
        <template v-for="summaryItem in summaryItems" :key="summaryItem.label">
          <dt class="font-semibold text-ink-muted">{{ summaryItem.label }}</dt>
          <dd class="text-ink">
            <RouterLink
              v-if="summaryItem.entryLink"
              :to="{ name: JOURNAL_ENTRY_DETAIL_ROUTE_NAME, params: { entryId: summaryItem.entryLink.entryId } }"
              :class="LINK_CLASS"
            >
              {{ summaryItem.entryLink.number }}
            </RouterLink>
            <template v-else>{{ summaryItem.text }}</template>
          </dd>
        </template>
      </dl>
      <div v-if="preview" class="space-y-3">
        <h3 class="font-bold text-ink">Closing preview</h3>
        <p v-if="preview.isMappingMissing" class="text-warning">
          {{ MAPPING_MISSING_TEXT }}
          <RouterLink :to="{ name: POSTING_SETTINGS_ROUTE_NAME }" :class="LINK_CLASS">{{ MAPPING_LINK_LABEL }}</RouterLink>
        </p>
        <DataTable :columns="CLOSING_PREVIEW_COLUMNS" :rows="preview.rows" :row-key="ROW_KEY" :empty-text="PREVIEW_EMPTY_TEXT">
          <template #cell-account="{ row }">{{ row.accountText }}</template>
          <template #cell-debit="{ row }"><span class="block text-right tabular-nums">{{ row.debit }}</span></template>
          <template #cell-credit="{ row }"><span class="block text-right tabular-nums">{{ row.credit }}</span></template>
        </DataTable>
        <p class="text-ink">
          Net income:
          <span class="font-semibold tabular-nums" :class="preview.netIncome.isNegative ? 'text-danger' : 'text-ink'">
            {{ preview.netIncome.text }}
          </span>
        </p>
      </div>
      <div v-if="actions.canPrepare || actions.canPost || actions.canUndo" class="flex flex-wrap gap-2">
        <button v-if="actions.canPrepare" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy" @click="emit('prepare')">
          {{ PREPARE_LABEL }}
        </button>
        <button v-if="actions.canPost" type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isBusy" @click="emit('post')">
          {{ POST_LABEL }}
        </button>
        <button v-if="actions.canUndo" type="button" :class="DESTRUCTIVE_BUTTON_CLASS" :disabled="isBusy" @click="emit('undo')">
          {{ UNDO_LABEL }}
        </button>
      </div>
    </div>
  </section>
</template>
