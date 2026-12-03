<script setup>
import { computed } from 'vue'
import { Plus, Trash2, UserRound } from '@lucide/vue'
import { SCHOOL_DAY_OPTIONS, buildMeetingRowHeading, formatMeetingCount } from '@/utils/scheduleDisplay.js'
import {
  MEETING_STEP_MINUTES,
  SCHOOL_DAY_END,
  SCHOOL_DAY_START,
  appendMeeting,
  buildTeacherOverrideChanges,
  findTeacherOption,
  getMeetingErrors,
  listMeetingTeacherOptions,
  removeMeetingAt,
} from '@/utils/scheduleForm.js'
import { buildRoomOptionLabel } from '@/utils/roomDisplay.js'
import { buildAdviserOptionLabel } from '@/utils/sectionDisplay.js'

const DAY_PLACEHOLDER = 'Day…'
const EMPTY_TEXT = 'No meetings yet. Use Add meeting to schedule the first one.'
const NO_MAIN_TEACHER_TEXT = 'Choose the main teacher above'
const MAIN_TEACHER_CHIP = 'Main teacher'
const OVERRIDE_TOGGLE_LABEL = 'Different teacher'
const MEETING_TEACHER_LABEL = 'Teacher for this meeting'
const MEETING_TEACHER_PLACEHOLDER = 'Select a teacher'
const SECONDS_PER_MINUTE = 60
const TIME_STEP_SECONDS = MEETING_STEP_MINUTES * SECONDS_PER_MINUTE
const MEETINGS_ERROR_ID = 'class-meetings-error'
const FIELD_LABEL_CLASS = 'mb-1 block text-xs font-semibold text-ink-muted'
const CARD_CLASS = 'rounded-lg border border-line bg-surface p-3'
const OVERRIDE_CARD_CLASS = 'border-l-4 border-l-accent'
const COUNT_CHIP_CLASS = 'rounded-full bg-neutral-soft px-2.5 py-0.5 text-xs font-bold text-neutral'
const MAIN_CHIP_CLASS = 'rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-bold text-accent'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const SECONDARY_BUTTON_CLASS =
  'inline-flex items-center gap-1.5 rounded-md border border-line bg-surface px-3 py-1.5 text-sm font-semibold hover:bg-accent-soft focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'
const CHECKBOX_CLASS =
  'size-4 accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1'
const CONFLICT_CLASS = 'mt-1 rounded-md border border-danger/30 bg-danger-soft px-2 py-1 text-xs text-danger'

const props = defineProps({
  modelValue: { type: Array, required: true },
  roomOptions: { type: Array, required: true },
  mainTeacherOptions: { type: Array, required: true },
  teacherOptions: { type: Array, required: true },
  mainTeacherId: { type: String, default: '' },
  defaultRoomId: { type: String, default: '' },
  roomPlaceholder: { type: String, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const meetingErrors = computed(() => props.modelValue.map((_meeting, meetingIndex) => getMeetingErrors(props.fieldErrors, meetingIndex)))
const listError = computed(() => props.fieldErrors.meetings?.[0] ?? '')
const rowTeacherOptions = computed(() => listMeetingTeacherOptions(props.teacherOptions, props.mainTeacherId))
const mainTeacherLabel = computed(() =>
  buildAdviserOptionLabel(findTeacherOption(props.mainTeacherOptions, props.mainTeacherId)),
)

function changeMeeting(meetingIndex, meetingChanges) {
  emit(
    'update:modelValue',
    props.modelValue.map((meeting, index) => (index === meetingIndex ? { ...meeting, ...meetingChanges } : meeting)),
  )
}

function toggleTeacherOverride(meetingIndex, isChecked) {
  changeMeeting(meetingIndex, buildTeacherOverrideChanges(isChecked))
}

function addMeeting() {
  emit('update:modelValue', appendMeeting(props.modelValue, props.defaultRoomId))
}

function removeMeeting(meetingIndex) {
  emit('update:modelValue', removeMeetingAt(props.modelValue, meetingIndex))
}

function getFieldId(meetingIndex, fieldKey) {
  return `class-meeting-${meetingIndex}-${fieldKey}`
}

function getErrorId(meetingIndex, fieldKey) {
  return `${getFieldId(meetingIndex, fieldKey)}-error`
}

function getDescribedBy(meetingIndex, fieldKey) {
  if (!meetingErrors.value[meetingIndex][fieldKey]) return undefined
  return getErrorId(meetingIndex, fieldKey)
}
</script>

<template>
  <fieldset class="space-y-3">
    <div class="flex items-center justify-between">
      <legend class="text-sm font-semibold text-ink">Meetings</legend>
      <span :class="COUNT_CHIP_CLASS">{{ formatMeetingCount(modelValue.length) }}</span>
    </div>
    <p v-if="listError" :id="MEETINGS_ERROR_ID" class="text-xs text-danger">{{ listError }}</p>
    <p
      v-if="modelValue.length === 0"
      class="rounded-lg border border-dashed border-line px-4 py-6 text-center text-sm text-ink-muted"
    >
      {{ EMPTY_TEXT }}
    </p>
    <ol class="space-y-3">
      <li
        v-for="(meeting, meetingIndex) in modelValue"
        :key="meetingIndex"
        :class="[CARD_CLASS, meeting.has_teacher_override ? OVERRIDE_CARD_CLASS : '']"
      >
        <div class="flex items-center justify-between">
          <p class="text-sm font-semibold text-ink tabular-nums">{{ buildMeetingRowHeading(meeting, meetingIndex) }}</p>
          <button
            type="button"
            :class="SECONDARY_BUTTON_CLASS"
            class="text-danger"
            :disabled="isDisabled"
            :aria-label="`Remove meeting ${meetingIndex + 1}`"
            @click="removeMeeting(meetingIndex)"
          >
            <Trash2 :size="16" aria-hidden="true" />
          </button>
        </div>
        <div class="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-12">
          <div class="col-span-2 sm:col-span-3">
            <label :for="getFieldId(meetingIndex, 'day')" :class="FIELD_LABEL_CLASS">Day</label>
            <select
              :id="getFieldId(meetingIndex, 'day')"
              :value="meeting.day"
              :class="INPUT_CLASS"
              :disabled="isDisabled"
              :aria-invalid="Boolean(meetingErrors[meetingIndex].day)"
              :aria-describedby="getDescribedBy(meetingIndex, 'day')"
              @change="changeMeeting(meetingIndex, { day: $event.target.value })"
            >
              <option value="" disabled>{{ DAY_PLACEHOLDER }}</option>
              <option v-for="dayOption in SCHOOL_DAY_OPTIONS" :key="dayOption.value" :value="dayOption.value">
                {{ dayOption.label }}
              </option>
            </select>
            <p v-if="meetingErrors[meetingIndex].day" :id="getErrorId(meetingIndex, 'day')" class="mt-1 text-xs text-danger">
              {{ meetingErrors[meetingIndex].day }}
            </p>
          </div>
          <div class="sm:col-span-2">
            <label :for="getFieldId(meetingIndex, 'start_time')" :class="FIELD_LABEL_CLASS">Start</label>
            <input
              :id="getFieldId(meetingIndex, 'start_time')"
              type="time"
              :step="TIME_STEP_SECONDS"
              :min="SCHOOL_DAY_START"
              :max="SCHOOL_DAY_END"
              :value="meeting.start_time"
              :class="INPUT_CLASS"
              class="tabular-nums"
              :disabled="isDisabled"
              :aria-invalid="Boolean(meetingErrors[meetingIndex].start_time)"
              :aria-describedby="getDescribedBy(meetingIndex, 'start_time')"
              @input="changeMeeting(meetingIndex, { start_time: $event.target.value })"
            />
            <p
              v-if="meetingErrors[meetingIndex].start_time"
              :id="getErrorId(meetingIndex, 'start_time')"
              class="mt-1 text-xs text-danger"
            >
              {{ meetingErrors[meetingIndex].start_time }}
            </p>
          </div>
          <div class="sm:col-span-2">
            <label :for="getFieldId(meetingIndex, 'end_time')" :class="FIELD_LABEL_CLASS">End</label>
            <input
              :id="getFieldId(meetingIndex, 'end_time')"
              type="time"
              :step="TIME_STEP_SECONDS"
              :min="SCHOOL_DAY_START"
              :max="SCHOOL_DAY_END"
              :value="meeting.end_time"
              :class="INPUT_CLASS"
              class="tabular-nums"
              :disabled="isDisabled"
              :aria-invalid="Boolean(meetingErrors[meetingIndex].end_time)"
              :aria-describedby="getDescribedBy(meetingIndex, 'end_time')"
              @input="changeMeeting(meetingIndex, { end_time: $event.target.value })"
            />
            <p
              v-if="meetingErrors[meetingIndex].end_time"
              :id="getErrorId(meetingIndex, 'end_time')"
              class="mt-1 text-xs text-danger"
            >
              {{ meetingErrors[meetingIndex].end_time }}
            </p>
          </div>
          <div class="col-span-2 sm:col-span-5">
            <label :for="getFieldId(meetingIndex, 'room_id')" :class="FIELD_LABEL_CLASS">Room</label>
            <select
              :id="getFieldId(meetingIndex, 'room_id')"
              :value="meeting.room_id"
              :class="INPUT_CLASS"
              :disabled="isDisabled"
              :aria-invalid="Boolean(meetingErrors[meetingIndex].room_id)"
              :aria-describedby="getDescribedBy(meetingIndex, 'room_id')"
              @change="changeMeeting(meetingIndex, { room_id: $event.target.value })"
            >
              <option value="">{{ roomPlaceholder }}</option>
              <option v-for="room in roomOptions" :key="room.id" :value="String(room.id)">
                {{ buildRoomOptionLabel(room) }}
              </option>
            </select>
            <p
              v-if="meetingErrors[meetingIndex].room_id"
              :id="getErrorId(meetingIndex, 'room_id')"
              class="mt-1 text-xs text-danger"
            >
              {{ meetingErrors[meetingIndex].room_id }}
            </p>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line pt-3">
          <template v-if="!meeting.has_teacher_override">
            <UserRound :size="16" class="text-ink-muted" aria-hidden="true" />
            <span :class="mainTeacherLabel ? 'text-sm text-ink' : 'text-sm italic text-ink-muted'">
              {{ mainTeacherLabel || NO_MAIN_TEACHER_TEXT }}
            </span>
            <span :class="MAIN_CHIP_CLASS">{{ MAIN_TEACHER_CHIP }}</span>
          </template>
          <template v-else>
            <label :for="getFieldId(meetingIndex, 'teacher_id')" class="sr-only">{{ MEETING_TEACHER_LABEL }}</label>
            <select
              :id="getFieldId(meetingIndex, 'teacher_id')"
              :value="meeting.teacher_id"
              :class="INPUT_CLASS"
              class="sm:w-64"
              :disabled="isDisabled"
              :aria-invalid="Boolean(meetingErrors[meetingIndex].teacher_id)"
              :aria-describedby="getDescribedBy(meetingIndex, 'teacher_id')"
              @change="changeMeeting(meetingIndex, { teacher_id: $event.target.value })"
            >
              <option value="" disabled>{{ MEETING_TEACHER_PLACEHOLDER }}</option>
              <option v-for="teacher in rowTeacherOptions" :key="teacher.id" :value="String(teacher.id)">
                {{ buildAdviserOptionLabel(teacher) }}
              </option>
            </select>
          </template>
          <label class="ml-auto inline-flex items-center gap-2 text-sm text-ink">
            <input
              :id="getFieldId(meetingIndex, 'has_teacher_override')"
              type="checkbox"
              :class="CHECKBOX_CLASS"
              :checked="meeting.has_teacher_override"
              :disabled="isDisabled"
              @change="toggleTeacherOverride(meetingIndex, $event.target.checked)"
            />
            {{ OVERRIDE_TOGGLE_LABEL }}
          </label>
        </div>
        <p
          v-if="meetingErrors[meetingIndex].teacher_id"
          :id="getErrorId(meetingIndex, 'teacher_id')"
          class="mt-1 text-xs text-danger"
        >
          {{ meetingErrors[meetingIndex].teacher_id }}
        </p>
        <p v-if="meetingErrors[meetingIndex].meeting" role="alert" :class="CONFLICT_CLASS">
          {{ meetingErrors[meetingIndex].meeting }}
        </p>
      </li>
    </ol>
    <button type="button" :class="SECONDARY_BUTTON_CLASS" class="text-ink" :disabled="isDisabled" @click="addMeeting">
      <Plus :size="16" aria-hidden="true" />
      Add meeting
    </button>
  </fieldset>
</template>
