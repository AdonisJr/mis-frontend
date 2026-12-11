<script setup>
import { Ban, Eye, Pencil, SlidersHorizontal } from '@lucide/vue'
import { isActiveLoan } from '@/utils/loanAmortizationDisplay.js'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  loan: { type: Object, required: true },
  isReadOnly: { type: Boolean, default: false },
})

const emit = defineEmits(['view', 'edit', 'adjust', 'cancel'])
</script>

<template>
  <div class="flex justify-end gap-2">
    <button
      type="button"
      :class="SECONDARY_BUTTON_CLASS"
      class="text-ink"
      :aria-label="`View ${loan.pay_item_type.name}`"
      @click="emit('view')"
    >
      <Eye :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">View</span>
    </button>
    <button
      v-if="loan.is_editable && !isReadOnly"
      type="button"
      :class="SECONDARY_BUTTON_CLASS"
      class="text-ink"
      :aria-label="`Edit ${loan.pay_item_type.name}`"
      @click="emit('edit')"
    >
      <Pencil :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">Edit</span>
    </button>
    <button
      v-if="isActiveLoan(loan)"
      type="button"
      :class="SECONDARY_BUTTON_CLASS"
      class="text-ink"
      :aria-label="`Adjust ${loan.pay_item_type.name}`"
      @click="emit('adjust')"
    >
      <SlidersHorizontal :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">Adjust</span>
    </button>
    <button
      v-if="isActiveLoan(loan)"
      type="button"
      :class="SECONDARY_BUTTON_CLASS"
      class="text-danger"
      :aria-label="`Cancel ${loan.pay_item_type.name}`"
      @click="emit('cancel')"
    >
      <Ban :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">Cancel</span>
    </button>
  </div>
</template>
