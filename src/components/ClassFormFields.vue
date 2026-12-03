<script setup>
import { computed } from 'vue'
import { UserRound } from '@lucide/vue'
import { buildSectionOptionLabel } from '@/utils/scheduleDisplay.js'
import { applyMainTeacher } from '@/utils/scheduleForm.js'
import { buildAdviserOptionLabel } from '@/utils/sectionDisplay.js'
import { getFirstFieldError } from '@/utils/sectionForm.js'

const TEACHER_FIELD = 'teacher_id'
const TEACHER_FIELD_ID = 'class-teacher_id'
const TEACHER_ERROR_ID = 'class-teacher_id-error'
const TEACHER_HELP_ID = 'class-teacher_id-help'
const TEACHER_PLACEHOLDER = 'Select a teacher'
const CLASS_CAPTION = 'Class'
const MAIN_TEACHER_LABEL = 'Main teacher'
const MAIN_TEACHER_HELP = 'Teaches every meeting unless a meeting is set to a different teacher.'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  scheduleRow: { type: Object, required: true },
  section: { type: Object, required: true },
  teacherOptions: { type: Array, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const sectionLabel = computed(() => buildSectionOptionLabel(props.section))
const teacherError = computed(() => getFirstFieldError(props.fieldErrors, TEACHER_FIELD))
const teacherDescribedBy = computed(() => (teacherError.value ? `${TEACHER_HELP_ID} ${TEACHER_ERROR_ID}` : TEACHER_HELP_ID))
const entryError = computed(() => getFirstFieldError(props.fieldErrors, 'curriculum_entry_id'))
const sectionError = computed(() => getFirstFieldError(props.fieldErrors, 'section_id'))

function updateTeacher(teacherId) {
  emit('update:modelValue', applyMainTeacher(props.modelValue, teacherId))
}
</script>

<template>
  <div class="space-y-4">
    <div class="rounded-lg border border-line bg-parchment px-4 py-3">
      <p class="text-xs uppercase tracking-wider text-ink-muted">{{ CLASS_CAPTION }}</p>
      <p class="text-sm font-semibold text-ink">
        <span class="font-mono text-xs font-semibold">{{ scheduleRow.subject.code }}</span>
        {{ scheduleRow.subject.name }}
      </p>
      <p class="text-xs text-ink-muted">{{ sectionLabel }}</p>
      <p v-if="entryError" class="mt-1 text-xs text-danger">{{ entryError }}</p>
      <p v-if="sectionError" class="mt-1 text-xs text-danger">{{ sectionError }}</p>
    </div>
    <div>
      <label :for="TEACHER_FIELD_ID" class="mb-1 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
        <UserRound :size="16" aria-hidden="true" />
        {{ MAIN_TEACHER_LABEL }}
      </label>
      <select
        :id="TEACHER_FIELD_ID"
        :value="modelValue[TEACHER_FIELD]"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(teacherError)"
        :aria-describedby="teacherDescribedBy"
        @change="updateTeacher($event.target.value)"
      >
        <option value="" disabled>{{ TEACHER_PLACEHOLDER }}</option>
        <option v-for="teacher in teacherOptions" :key="teacher.id" :value="String(teacher.id)">
          {{ buildAdviserOptionLabel(teacher) }}
        </option>
      </select>
      <p :id="TEACHER_HELP_ID" class="mt-1 text-xs text-ink-muted">{{ MAIN_TEACHER_HELP }}</p>
      <p v-if="teacherError" :id="TEACHER_ERROR_ID" class="mt-1 text-xs text-danger">{{ teacherError }}</p>
    </div>
  </div>
</template>
