<script setup>
import { Ban, FileText } from '@lucide/vue'
import { canVoidPayment } from '@/utils/paymentDisplay.js'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  deposit: { type: Object, required: true },
})

const emit = defineEmits(['open', 'void'])
</script>

<template>
  <div class="flex justify-end gap-2">
    <button
      type="button"
      :class="SECONDARY_BUTTON_CLASS"
      class="text-ink"
      :aria-label="`Open ${deposit.deposit_number}`"
      @click="emit('open')"
    >
      <FileText :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">Open</span>
    </button>
    <button
      v-if="canVoidPayment(deposit)"
      type="button"
      :class="SECONDARY_BUTTON_CLASS"
      class="text-danger"
      :aria-label="`Void ${deposit.deposit_number}`"
      @click="emit('void')"
    >
      <Ban :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">Void</span>
    </button>
  </div>
</template>
