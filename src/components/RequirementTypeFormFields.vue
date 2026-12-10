<script setup>
import {
  DISPLAY_ORDER_MAX,
  DISPLAY_ORDER_MIN,
  REQUIREMENT_APPLIES_TO_OPTIONS,
  REQUIREMENT_TYPE_CODE_MAX_LENGTH,
  REQUIREMENT_TYPE_DESCRIPTION_MAX_LENGTH,
  REQUIREMENT_TYPE_NAME_MAX_LENGTH,
  toggleGradeLevelId,
} from '@/utils/requirementTypeForm.js'

const FIELD_ID_PREFIX = 'requirement-type-'
const LEVELS_HINT = 'Leave all unchecked for every level'
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  gradeLevels: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldError(fieldKey) {
  return props.fieldErrors[fieldKey]?.[0] ?? ''
}

function getLevelsError() {
  const levelErrors = props.fieldErrors.grade_level_ids ?? props.fieldErrors['grade_level_ids.0']
  return levelErrors?.[0] ?? ''
}

function getFieldId(fieldKey) {
  return FIELD_ID_PREFIX + fieldKey.replaceAll('_', '-')
}

function getErrorId(fieldKey) {
  return `${getFieldId(fieldKey)}-error`
}

function getDescribedBy(fieldKey) {
  return getFieldError(fieldKey) ? getErrorId(fieldKey) : undefined
}

function toggleLevel(gradeLevelId) {
  updateField('grade_level_ids', toggleGradeLevelId(props.modelValue.grade_level_ids, gradeLevelId))
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <label :for="getFieldId('name')" class="mb-1 block text-sm font-semibold text-ink">Name</label>
      <input
        :id="getFieldId('name')"
        type="text"
        autocomplete="off"
        :maxlength="REQUIREMENT_TYPE_NAME_MAX_LENGTH"
        :value="modelValue.name"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('name'))"
        :aria-describedby="getDescribedBy('name')"
        @input="updateField('name', $event.target.value)"
      />
      <p v-if="getFieldError('name')" :id="getErrorId('name')" class="mt-1 text-xs text-danger">{{ getFieldError('name') }}</p>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('code')" class="mb-1 block text-sm font-semibold text-ink">Code</label>
        <input
          :id="getFieldId('code')"
          type="text"
          autocomplete="off"
          :maxlength="REQUIREMENT_TYPE_CODE_MAX_LENGTH"
          :value="modelValue.code"
          :class="INPUT_CLASS"
          class="font-mono"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('code'))"
          :aria-describedby="getDescribedBy('code')"
          @input="updateField('code', $event.target.value)"
        />
        <p v-if="getFieldError('code')" :id="getErrorId('code')" class="mt-1 text-xs text-danger">{{ getFieldError('code') }}</p>
      </div>
      <div>
        <label :for="getFieldId('display_order')" class="mb-1 block text-sm font-semibold text-ink">Display order</label>
        <input
          :id="getFieldId('display_order')"
          type="number"
          :min="DISPLAY_ORDER_MIN"
          :max="DISPLAY_ORDER_MAX"
          step="1"
          :value="modelValue.display_order"
          :class="INPUT_CLASS"
          class="tabular-nums"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('display_order'))"
          :aria-describedby="getDescribedBy('display_order')"
          @input="updateField('display_order', $event.target.value)"
        />
        <p v-if="getFieldError('display_order')" :id="getErrorId('display_order')" class="mt-1 text-xs text-danger">
          {{ getFieldError('display_order') }}
        </p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('description')" class="mb-1 block text-sm font-semibold text-ink">
        Description <span class="font-normal text-ink-muted">(optional)</span>
      </label>
      <textarea
        :id="getFieldId('description')"
        rows="2"
        :maxlength="REQUIREMENT_TYPE_DESCRIPTION_MAX_LENGTH"
        :value="modelValue.description"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('description'))"
        :aria-describedby="getDescribedBy('description')"
        @input="updateField('description', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('description')" :id="getErrorId('description')" class="mt-1 text-xs text-danger">
        {{ getFieldError('description') }}
      </p>
    </div>

    <div>
      <label :for="getFieldId('applies_to')" class="mb-1 block text-sm font-semibold text-ink">Applies to</label>
      <select
        :id="getFieldId('applies_to')"
        :value="modelValue.applies_to"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('applies_to'))"
        :aria-describedby="getDescribedBy('applies_to')"
        @change="updateField('applies_to', $event.target.value)"
      >
        <option v-for="option in REQUIREMENT_APPLIES_TO_OPTIONS" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
      <p v-if="getFieldError('applies_to')" :id="getErrorId('applies_to')" class="mt-1 text-xs text-danger">
        {{ getFieldError('applies_to') }}
      </p>
    </div>

    <fieldset :aria-describedby="getLevelsError() ? getErrorId('grade_level_ids') : undefined">
      <legend class="mb-1 text-sm font-semibold text-ink">Grade levels</legend>
      <div class="grid gap-2 sm:grid-cols-2">
        <label v-for="gradeLevel in gradeLevels" :key="gradeLevel.id" class="flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            :checked="modelValue.grade_level_ids.includes(String(gradeLevel.id))"
            :disabled="isDisabled"
            class="size-4 rounded border-line text-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
            @change="toggleLevel(gradeLevel.id)"
          />
          {{ gradeLevel.name }}
        </label>
      </div>
      <p class="mt-1 text-xs text-ink-muted">{{ LEVELS_HINT }}</p>
      <p v-if="getLevelsError()" :id="getErrorId('grade_level_ids')" class="mt-1 text-xs text-danger">{{ getLevelsError() }}</p>
    </fieldset>

    <div>
      <label class="flex items-center gap-2 text-sm font-semibold text-ink">
        <input
          type="checkbox"
          :checked="modelValue.is_required"
          :disabled="isDisabled"
          class="size-4 rounded border-line text-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1"
          @change="updateField('is_required', $event.target.checked)"
        />
        Required
      </label>
      <p v-if="getFieldError('is_required')" class="mt-1 text-xs text-danger">{{ getFieldError('is_required') }}</p>
    </div>
  </div>
</template>
