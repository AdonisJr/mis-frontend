<script setup>
import { BREAK_MINUTES_MAX, GRACE_MINUTES_MAX, WORK_SCHEDULE_NAME_MAX_LENGTH } from '@/utils/workScheduleForm.js'
import { WEEKDAY_SHORT_LABELS } from '@/utils/workScheduleDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const FIELD_ID_PREFIX = 'work-schedule-'
const WORKDAY_LABEL = 'Workday'
const DAYS_LEGEND = 'Weekdays'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function updateDay(weekday, dayChanges) {
  const nextDays = props.modelValue.days.map((dayRow) => (dayRow.weekday === weekday ? { ...dayRow, ...dayChanges } : dayRow))
  emit('update:modelValue', { ...props.modelValue, days: nextDays })
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey.replaceAll('_', '-')
}

function getErrorId(fieldKey) {
  return `${getFieldId(fieldKey)}-error`
}

function getDescribedBy(fieldKey) {
  return getFirstFieldError(props.fieldErrors, fieldKey) ? getErrorId(fieldKey) : undefined
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <label :for="getFieldId('name')" class="mb-1 block text-sm font-semibold text-ink">Name</label>
      <input
        :id="getFieldId('name')"
        type="text"
        :value="modelValue.name"
        :maxlength="WORK_SCHEDULE_NAME_MAX_LENGTH"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'name'))"
        :aria-describedby="getDescribedBy('name')"
        @input="updateField('name', $event.target.value)"
      />
      <p v-if="getFirstFieldError(fieldErrors, 'name')" :id="getErrorId('name')" class="mt-1 text-xs text-danger">
        {{ getFirstFieldError(fieldErrors, 'name') }}
      </p>
    </div>

    <div class="grid gap-4 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('break_minutes')" class="mb-1 block text-sm font-semibold text-ink">Break (minutes)</label>
        <input
          :id="getFieldId('break_minutes')"
          type="number"
          inputmode="numeric"
          min="0"
          :max="BREAK_MINUTES_MAX"
          :value="modelValue.break_minutes"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'break_minutes'))"
          :aria-describedby="getDescribedBy('break_minutes')"
          @input="updateField('break_minutes', $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, 'break_minutes')" :id="getErrorId('break_minutes')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'break_minutes') }}
        </p>
      </div>
      <div>
        <label :for="getFieldId('grace_minutes')" class="mb-1 block text-sm font-semibold text-ink">Grace (minutes)</label>
        <input
          :id="getFieldId('grace_minutes')"
          type="number"
          inputmode="numeric"
          min="0"
          :max="GRACE_MINUTES_MAX"
          :value="modelValue.grace_minutes"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFirstFieldError(fieldErrors, 'grace_minutes'))"
          :aria-describedby="getDescribedBy('grace_minutes')"
          @input="updateField('grace_minutes', $event.target.value)"
        />
        <p v-if="getFirstFieldError(fieldErrors, 'grace_minutes')" :id="getErrorId('grace_minutes')" class="mt-1 text-xs text-danger">
          {{ getFirstFieldError(fieldErrors, 'grace_minutes') }}
        </p>
      </div>
    </div>

    <fieldset>
      <legend class="mb-1 block text-sm font-semibold text-ink">{{ DAYS_LEGEND }}</legend>
      <p v-if="getFirstFieldError(fieldErrors, 'days')" class="mb-1 text-xs text-danger" role="alert">
        {{ getFirstFieldError(fieldErrors, 'days') }}
      </p>
      <ul class="divide-y divide-line rounded-md border border-line">
        <li v-for="dayRow in modelValue.days" :key="dayRow.weekday" class="grid grid-cols-[4.5rem_1fr] items-start gap-2 px-3 py-2 sm:grid-cols-[4.5rem_8rem_1fr_1fr]">
          <span class="pt-2 text-sm font-semibold text-ink">{{ WEEKDAY_SHORT_LABELS[dayRow.weekday] }}</span>
          <label class="flex items-center gap-2 pt-2 text-sm text-ink">
            <input
              type="checkbox"
              :checked="dayRow.isWorkday"
              :disabled="isDisabled"
              @change="updateDay(dayRow.weekday, { isWorkday: $event.target.checked })"
            />
            {{ WORKDAY_LABEL }}
          </label>
          <div>
            <label :for="getFieldId(`day_${dayRow.weekday}_start_time`)" class="sr-only">
              {{ WEEKDAY_SHORT_LABELS[dayRow.weekday] }} start time
            </label>
            <input
              :id="getFieldId(`day_${dayRow.weekday}_start_time`)"
              type="time"
              :value="dayRow.start_time"
              :class="INPUT_CLASS"
              class="tabular-nums"
              :disabled="isDisabled || !dayRow.isWorkday"
              :aria-invalid="Boolean(getFirstFieldError(fieldErrors, `day_${dayRow.weekday}_start_time`))"
              :aria-describedby="getDescribedBy(`day_${dayRow.weekday}_start_time`)"
              @input="updateDay(dayRow.weekday, { start_time: $event.target.value })"
            />
            <p
              v-if="getFirstFieldError(fieldErrors, `day_${dayRow.weekday}_start_time`)"
              :id="getErrorId(`day_${dayRow.weekday}_start_time`)"
              class="mt-1 text-xs text-danger"
            >
              {{ getFirstFieldError(fieldErrors, `day_${dayRow.weekday}_start_time`) }}
            </p>
          </div>
          <div>
            <label :for="getFieldId(`day_${dayRow.weekday}_end_time`)" class="sr-only">
              {{ WEEKDAY_SHORT_LABELS[dayRow.weekday] }} end time
            </label>
            <input
              :id="getFieldId(`day_${dayRow.weekday}_end_time`)"
              type="time"
              :value="dayRow.end_time"
              :class="INPUT_CLASS"
              class="tabular-nums"
              :disabled="isDisabled || !dayRow.isWorkday"
              :aria-invalid="Boolean(getFirstFieldError(fieldErrors, `day_${dayRow.weekday}_end_time`))"
              :aria-describedby="getDescribedBy(`day_${dayRow.weekday}_end_time`)"
              @input="updateDay(dayRow.weekday, { end_time: $event.target.value })"
            />
            <p
              v-if="getFirstFieldError(fieldErrors, `day_${dayRow.weekday}_end_time`)"
              :id="getErrorId(`day_${dayRow.weekday}_end_time`)"
              class="mt-1 text-xs text-danger"
            >
              {{ getFirstFieldError(fieldErrors, `day_${dayRow.weekday}_end_time`) }}
            </p>
          </div>
        </li>
      </ul>
    </fieldset>
  </div>
</template>
