<script setup>
import { Pencil } from '@lucide/vue'
import HrCatalogRowActions from '@/components/HrCatalogRowActions.vue'

const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  leaveType: { type: Object, required: true },
})

const emit = defineEmits(['edit', 'deactivate', 'reactivate', 'delete'])
</script>

<template>
  <div v-if="leaveType.is_statutory" class="flex justify-end gap-2">
    <button
      type="button"
      :class="SECONDARY_BUTTON_CLASS"
      class="text-ink"
      :aria-label="`Edit ${leaveType.name}`"
      @click="emit('edit')"
    >
      <Pencil :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">Edit</span>
    </button>
  </div>
  <HrCatalogRowActions
    v-else
    :record="leaveType"
    :record-label="leaveType.name"
    @edit="emit('edit')"
    @deactivate="emit('deactivate')"
    @reactivate="emit('reactivate')"
    @delete="emit('delete')"
  />
</template>
