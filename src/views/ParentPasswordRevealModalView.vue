<script setup>
import { useToast } from 'vue-toastification'
import Modal from '@/components/modal/Modal.vue'
import MobileAccountPasswordReveal from '@/components/MobileAccountPasswordReveal.vue'
import MobileAccountSlipSheet from '@/components/MobileAccountSlipSheet.vue'
import {
  PARENT_SLIP_INSTRUCTIONS,
  PARENT_SLIP_TITLE,
  buildParentSlipFieldLines,
} from '@/utils/parentDisplay.js'

const REVEAL_TITLE = 'Temporary password'
const COPY_SUCCESS_MESSAGE = 'Password copied.'
const COPY_FAILED_MESSAGE = 'Could not copy. Select the password and copy it by hand.'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  slipRow: { type: Object, default: null },
})

const emit = defineEmits(['close'])

const toast = useToast()

async function copyTemporaryPassword() {
  try {
    await navigator.clipboard.writeText(props.slipRow.temporaryPassword)
    toast.success(COPY_SUCCESS_MESSAGE)
  } catch {
    toast.error(COPY_FAILED_MESSAGE)
  }
}

function printSlip() {
  window.print()
}
</script>

<template>
  <Modal :is-open="slipRow !== null" :title="REVEAL_TITLE" @close="emit('close')">
    <MobileAccountPasswordReveal
      v-if="slipRow !== null"
      :slip-row="slipRow"
      @copy="copyTemporaryPassword"
      @print="printSlip"
    />
    <template #footer>
      <button type="button" :class="PRIMARY_BUTTON_CLASS" @click="emit('close')">Done</button>
    </template>
  </Modal>

  <MobileAccountSlipSheet
    :slip-rows="slipRow ? [slipRow] : []"
    :title="PARENT_SLIP_TITLE"
    :instructions="PARENT_SLIP_INSTRUCTIONS"
    :build-field-lines="buildParentSlipFieldLines"
  />
</template>
