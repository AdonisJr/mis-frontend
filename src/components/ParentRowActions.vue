<script setup>
import { computed } from 'vue'
import { KeyRound, Unlink, UserCheck, UserX } from '@lucide/vue'
import {
  MOBILE_ACCOUNT_ACTION_DEACTIVATE,
  MOBILE_ACCOUNT_ACTION_REACTIVATE,
  MOBILE_ACCOUNT_ACTION_RESET,
  listMobileAccountActions,
} from '@/utils/mobileAccountDisplay.js'

const UNLINK_ACTION = 'unlink'
const UNLINK_BUTTON = Object.freeze({ action: UNLINK_ACTION, label: 'Unlink', icon: Unlink, textClass: 'text-danger' })
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const ROW_ACTION_BUTTONS = Object.freeze({
  [MOBILE_ACCOUNT_ACTION_RESET]: Object.freeze({ label: 'Reset password', icon: KeyRound, textClass: 'text-ink' }),
  [MOBILE_ACCOUNT_ACTION_DEACTIVATE]: Object.freeze({ label: 'Deactivate', icon: UserX, textClass: 'text-danger' }),
  [MOBILE_ACCOUNT_ACTION_REACTIVATE]: Object.freeze({ label: 'Reactivate', icon: UserCheck, textClass: 'text-ink' }),
})

const props = defineProps({
  status: { type: String, required: true },
  isBusy: { type: Boolean, default: false },
  isUnlinkShown: { type: Boolean, default: false },
})

const emit = defineEmits([
  MOBILE_ACCOUNT_ACTION_RESET,
  MOBILE_ACCOUNT_ACTION_DEACTIVATE,
  MOBILE_ACCOUNT_ACTION_REACTIVATE,
  UNLINK_ACTION,
])

const actionButtons = computed(() => {
  const accountButtons = listMobileAccountActions(props.status)
    .filter((action) => ROW_ACTION_BUTTONS[action])
    .map((action) => ({ action, ...ROW_ACTION_BUTTONS[action] }))
  return props.isUnlinkShown ? [...accountButtons, UNLINK_BUTTON] : accountButtons
})
</script>

<template>
  <div class="flex justify-end gap-2">
    <button
      v-for="actionButton in actionButtons"
      :key="actionButton.action"
      type="button"
      :class="[SECONDARY_BUTTON_CLASS, actionButton.textClass]"
      :aria-label="actionButton.label"
      :disabled="isBusy"
      @click="emit(actionButton.action)"
    >
      <component :is="actionButton.icon" :size="16" aria-hidden="true" />
      <span class="hidden sm:inline">{{ actionButton.label }}</span>
    </button>
  </div>
</template>
