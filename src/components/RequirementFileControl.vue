<script setup>
import { ref } from 'vue'
import { Eye, Paperclip, Trash2 } from '@lucide/vue'
import { formatFileSize } from '@/utils/studentRequirementDisplay.js'

const FILE_ACCEPT = '.pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png'
const FILE_HINT = 'PDF, JPG or PNG, up to 5 MB'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

defineProps({
  file: { type: Object, default: null },
  fileError: { type: String, default: '' },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['pick', 'remove', 'view'])

const fileInput = ref(null)

function openPicker() {
  fileInput.value?.click()
}

function handleChange(changeEvent) {
  const pickedFile = changeEvent.target.files?.[0]
  // reset so picking the same file again fires another change
  changeEvent.target.value = ''
  if (pickedFile) emit('pick', pickedFile)
}
</script>

<template>
  <div class="space-y-1">
    <div class="flex flex-wrap items-center gap-2">
      <input ref="fileInput" type="file" :accept="FILE_ACCEPT" class="hidden" tabindex="-1" @change="handleChange" />
      <span v-if="file" class="max-w-60 truncate text-sm text-ink" :title="file.name">
        {{ file.name }} <span class="text-ink-muted tabular-nums">({{ formatFileSize(file.size) }})</span>
      </span>
      <span v-else class="text-sm text-ink-muted">No file attached</span>
      <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isDisabled" @click="openPicker">
        <Paperclip :size="16" aria-hidden="true" />
        {{ file ? 'Replace' : 'Attach' }}
      </button>
      <button v-if="file" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isDisabled" @click="emit('view')">
        <Eye :size="16" aria-hidden="true" />
        View
      </button>
      <button v-if="file" type="button" :class="SECONDARY_BUTTON_CLASS" class="text-danger" :disabled="isDisabled" @click="emit('remove')">
        <Trash2 :size="16" aria-hidden="true" />
        Remove
      </button>
    </div>
    <p class="text-xs text-ink-muted">{{ FILE_HINT }}</p>
    <p v-if="fileError" role="alert" class="text-xs text-danger">{{ fileError }}</p>
  </div>
</template>
