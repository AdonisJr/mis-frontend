<script setup>
import { Ban, Undo2 } from '@lucide/vue'
import { CHANGED_AFTER_CLAIM_CHIP } from '@/utils/governmentClaimDisplay.js'

const EMPTY_TEXT = 'No students on this claim.'
const HEADER_CLASS = 'px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted'
const CHIP_CLASS = 'inline-block rounded-full px-2.5 py-0.5 text-xs font-bold'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  rows: { type: Array, required: true },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['disallow', 'undo'])
</script>

<template>
  <div class="overflow-x-auto">
    <table class="w-full text-left text-sm">
      <thead class="bg-parchment">
        <tr>
          <th scope="col" :class="HEADER_CLASS">Student</th>
          <th scope="col" :class="HEADER_CLASS">Reference no.</th>
          <th scope="col" :class="[HEADER_CLASS, 'text-right']">Claimed</th>
          <th scope="col" :class="HEADER_CLASS">Status</th>
          <th scope="col" :class="[HEADER_CLASS, 'text-right']">Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="rows.length === 0">
          <td colspan="5" class="border-t border-line px-4 py-8 text-center text-ink-muted">{{ EMPTY_TEXT }}</td>
        </tr>
        <tr v-for="row in rows" :key="row.key" class="border-t border-line align-top hover:bg-accent-soft">
          <td class="px-4 py-2.5">
            <span class="block font-semibold text-ink">{{ row.studentName }}</span>
            <span class="block text-xs tabular-nums text-ink-muted">{{ row.lrn }}</span>
          </td>
          <td class="px-4 py-2.5 text-ink">{{ row.referenceText }}</td>
          <td class="px-4 py-2.5 text-right tabular-nums text-ink">
            {{ row.claimedText }}
            <span v-if="row.hasChanged" class="mt-1 block text-xs">
              <span :class="[CHIP_CLASS, CHANGED_AFTER_CLAIM_CHIP.colorClass]">{{ CHANGED_AFTER_CLAIM_CHIP.label }}</span>
              <span class="mt-1 block text-ink-muted">{{ row.changedText }}</span>
            </span>
          </td>
          <td class="px-4 py-2.5">
            <span v-if="row.statusChip" :class="[CHIP_CLASS, row.statusChip.colorClass]">{{ row.statusChip.label }}</span>
            <span v-if="row.reasonText" class="mt-1 block text-xs text-ink-muted">{{ row.reasonText }}</span>
          </td>
          <td class="px-4 py-2.5">
            <div class="flex justify-end gap-2">
              <button
                v-if="row.canDisallow"
                type="button"
                :class="SECONDARY_BUTTON_CLASS"
                class="text-danger"
                :disabled="isDisabled"
                :aria-label="`Disallow ${row.studentName}`"
                @click="emit('disallow', row)"
              >
                <Ban :size="16" aria-hidden="true" />
                <span class="hidden sm:inline">Disallow</span>
              </button>
              <button
                v-if="row.canUndo"
                type="button"
                :class="SECONDARY_BUTTON_CLASS"
                class="text-ink"
                :disabled="isDisabled"
                :aria-label="`Undo disallowance for ${row.studentName}`"
                @click="emit('undo', row)"
              >
                <Undo2 :size="16" aria-hidden="true" />
                <span class="hidden sm:inline">Undo</span>
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
