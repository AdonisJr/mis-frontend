<script setup>
import { computed, ref, watch } from 'vue'
import { useToast } from 'vue-toastification'
import { Plus, Trash2 } from '@lucide/vue'
import { HTTP_FORBIDDEN, HTTP_UNAUTHORIZED } from '@/services/http.js'
import * as hrReviewApi from '@/services/performanceService.js'
import * as queueReviewApi from '@/services/reviewQueueService.js'
import { routeValidationError } from '@/utils/disbursementErrorRouting.js'
import { REVIEW_SCOPE_HR, REVIEW_SCOPE_QUEUE, listReviewActions } from '@/utils/performanceReviewDisplay.js'
import {
  GOALS_MAX,
  GOAL_FIELD_KEYS,
  GOAL_MAX_LENGTH,
  addGoal,
  buildGoalsPayload,
  createGoalsForm,
  findGoalErrors,
  removeGoal,
} from '@/utils/reviewNotesForm.js'

const REVIEW_APIS = Object.freeze({ [REVIEW_SCOPE_HR]: hrReviewApi, [REVIEW_SCOPE_QUEUE]: queueReviewApi })
const ACTION_GOALS = 'goals'
const SAVE_SUCCESS_MESSAGE = 'Goals saved.'
const SAVE_FAILED_MESSAGE = 'Could not save the goals.'
const INVALID_FIELDS_MESSAGE = 'Check the highlighted fields.'
const NO_GOALS_TEXT = 'No goals set.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const PRIMARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent hover:bg-accent/90 focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  review: { type: Object, required: true },
  reviewScope: { type: String, required: true },
})

const emit = defineEmits(['saved', 'stale', 'update:isDirty'])

const goalsForm = ref(createGoalsForm(props.review))
const fieldErrors = ref({})
const isSaving = ref(false)

const toast = useToast()

const canEditGoals = computed(() => listReviewActions(props.review, props.reviewScope).includes(ACTION_GOALS))
const isDirty = computed(() => JSON.stringify(goalsForm.value) !== JSON.stringify(createGoalsForm(props.review)))

function toastRequestError(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return
  toast.error(error.response?.data?.message ?? fallbackMessage)
}

function getGoalError(goalIndex) {
  return fieldErrors.value[`goals.${goalIndex}`]?.[0] ?? ''
}

function updateGoal(goalIndex, goalText) {
  goalsForm.value = { goals: goalsForm.value.goals.map((goal, index) => (index === goalIndex ? goalText : goal)) }
}

function applySaveError(error) {
  const routedError = routeValidationError(error, GOAL_FIELD_KEYS)
  fieldErrors.value = routedError.fieldErrors
  if (routedError.shouldReload) {
    toast.error(routedError.message || SAVE_FAILED_MESSAGE)
    return emit('stale')
  }
  if (Object.keys(routedError.fieldErrors).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  toastRequestError(error, SAVE_FAILED_MESSAGE)
  if (error.response?.status === HTTP_FORBIDDEN) emit('stale')
}

async function saveGoals() {
  if (isSaving.value || !canEditGoals.value) return
  fieldErrors.value = findGoalErrors(goalsForm.value)
  if (Object.keys(fieldErrors.value).length > 0) return toast.error(INVALID_FIELDS_MESSAGE)
  isSaving.value = true
  try {
    const saveResponse = await REVIEW_APIS[props.reviewScope].replaceReviewGoals(props.review.id, buildGoalsPayload(goalsForm.value))
    toast.success(SAVE_SUCCESS_MESSAGE)
    emit('saved', saveResponse?.performance_review)
  } catch (error) {
    applySaveError(error)
  } finally {
    isSaving.value = false
  }
}

watch(isDirty, (isNowDirty) => emit('update:isDirty', isNowDirty), { immediate: true })
</script>

<template>
  <section class="rounded-lg border border-line bg-surface">
    <div class="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
      <h2 class="text-sm font-bold text-ink">Goals</h2>
      <div v-if="canEditGoals" class="flex flex-wrap gap-2">
        <button type="button" :class="SECONDARY_BUTTON_CLASS" :disabled="isSaving || goalsForm.goals.length >= GOALS_MAX" @click="goalsForm = addGoal(goalsForm)">
          <Plus :size="16" aria-hidden="true" />
          Add goal
        </button>
        <button type="button" :class="PRIMARY_BUTTON_CLASS" :disabled="isSaving" @click="saveGoals">
          {{ isSaving ? 'Saving…' : 'Save goals' }}
        </button>
      </div>
    </div>
    <div class="px-4 py-4">
      <p v-if="fieldErrors.goals" class="mb-2 text-xs text-danger">{{ fieldErrors.goals[0] }}</p>
      <p v-if="goalsForm.goals.length === 0" class="text-sm text-ink-muted">{{ NO_GOALS_TEXT }}</p>
      <ol v-else-if="canEditGoals" class="space-y-2">
        <li v-for="(goalText, goalIndex) in goalsForm.goals" :key="goalIndex" class="flex items-start gap-2">
          <div class="flex-1">
            <label :for="`review-goal-${goalIndex}`" class="sr-only">Goal {{ goalIndex + 1 }}</label>
            <input
              :id="`review-goal-${goalIndex}`"
              type="text"
              :maxlength="GOAL_MAX_LENGTH"
              :value="goalText"
              :class="INPUT_CLASS"
              :disabled="isSaving"
              :aria-invalid="Boolean(getGoalError(goalIndex))"
              @input="updateGoal(goalIndex, $event.target.value)"
            />
            <p v-if="getGoalError(goalIndex)" class="mt-1 text-xs text-danger">{{ getGoalError(goalIndex) }}</p>
          </div>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            :disabled="isSaving"
            :aria-label="`Remove goal ${goalIndex + 1}`"
            @click="goalsForm = removeGoal(goalsForm, goalIndex)"
          >
            <Trash2 :size="16" aria-hidden="true" />
          </button>
        </li>
      </ol>
      <ol v-else class="list-decimal space-y-1 pl-5 text-sm text-ink">
        <li v-for="(goalText, goalIndex) in goalsForm.goals" :key="goalIndex">{{ goalText }}</li>
      </ol>
    </div>
  </section>
</template>
