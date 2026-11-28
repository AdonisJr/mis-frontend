<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import ConfirmDialog from '@/components/modal/ConfirmDialog.vue'
import ParentPasswordRevealModalView from '@/views/ParentPasswordRevealModalView.vue'
import { deactivateParent, reactivateParent, resetParentPassword } from '@/services/parentService.js'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import {
  MOBILE_ACCOUNT_ACTION_DEACTIVATE,
  MOBILE_ACCOUNT_ACTION_REACTIVATE,
  MOBILE_ACCOUNT_ACTION_RESET,
} from '@/utils/mobileAccountDisplay.js'
import { buildParentAccountConfirm, buildParentSlipRow } from '@/utils/parentDisplay.js'

const ACTION_FAILED_MESSAGE = 'Could not update the parent account.'
const ACTION_SERVICES = Object.freeze({
  [MOBILE_ACCOUNT_ACTION_RESET]: resetParentPassword,
  [MOBILE_ACCOUNT_ACTION_DEACTIVATE]: deactivateParent,
  [MOBILE_ACCOUNT_ACTION_REACTIVATE]: reactivateParent,
})
const ACTION_SUCCESS_MESSAGES = Object.freeze({
  [MOBILE_ACCOUNT_ACTION_RESET]: 'Temporary password reset.',
  [MOBILE_ACCOUNT_ACTION_DEACTIVATE]: 'Parent account deactivated.',
  [MOBILE_ACCOUNT_ACTION_REACTIVATE]: 'Parent account reactivated.',
})

const props = defineProps({
  accountAction: { type: Object, default: null },
})

const emit = defineEmits(['close', 'changed'])

const isActionBusy = ref(false)
const revealedSlipRow = ref(null)

const toast = useToast()

const confirmContent = computed(() => buildParentAccountConfirm(props.accountAction?.action, props.accountAction?.parent))
const isConfirmOpen = computed(() => props.accountAction !== null && revealedSlipRow.value === null)

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function showActionResult(actionResponse) {
  emit('changed')
  revealedSlipRow.value = buildParentSlipRow(actionResponse.parent, actionResponse.temporary_password)
  if (revealedSlipRow.value === null) emit('close')
}

async function confirmAction() {
  if (isActionBusy.value) return
  isActionBusy.value = true
  const { parent, action } = props.accountAction
  try {
    const actionResponse = await ACTION_SERVICES[action](parent.id)
    toast.success(ACTION_SUCCESS_MESSAGES[action])
    showActionResult(actionResponse)
  } catch (error) {
    toastRequestError(error, ACTION_FAILED_MESSAGE)
    emit('changed')
    emit('close')
  } finally {
    isActionBusy.value = false
  }
}

function cancelAction() {
  if (isActionBusy.value) return
  emit('close')
}

function closeReveal() {
  revealedSlipRow.value = null
  emit('close')
}

watch(
  () => props.accountAction,
  () => {
    revealedSlipRow.value = null
  },
)
</script>

<template>
  <ConfirmDialog
    :is-open="isConfirmOpen"
    :title="confirmContent?.title ?? ''"
    :message="confirmContent?.message ?? ''"
    :confirm-label="confirmContent?.confirmLabel"
    :is-destructive="confirmContent?.isDestructive ?? false"
    :is-loading="isActionBusy"
    @confirm="confirmAction"
    @cancel="cancelAction"
  />

  <ParentPasswordRevealModalView :slip-row="revealedSlipRow" @close="closeReveal" />
</template>
