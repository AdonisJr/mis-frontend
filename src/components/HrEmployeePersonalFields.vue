<script setup>
import { CIVIL_STATUS_OPTIONS, SEX_OPTIONS } from '@/utils/hrEmployeeDisplay.js'
import {
  ADDRESS_MAX_LENGTH,
  CONTACT_MAX_LENGTH,
  EMERGENCY_NAME_MAX_LENGTH,
  EMERGENCY_NUMBER_MAX_LENGTH,
  EMERGENCY_RELATIONSHIP_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PERSONAL_EMAIL_MAX_LENGTH,
  SUFFIX_MAX_LENGTH,
} from '@/utils/hrEmployeeForm.js'

const FIELD_ID_PREFIX = 'hr-employee-'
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

function getFieldError(fieldKey) {
  return props.fieldErrors[fieldKey]?.[0] ?? ''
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
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('last_name')" class="mb-1 block text-sm font-semibold text-ink">Last name</label>
        <input
          :id="getFieldId('last_name')"
          type="text"
          autocomplete="off"
          :maxlength="NAME_MAX_LENGTH"
          :value="modelValue.last_name"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('last_name'))"
          :aria-describedby="getDescribedBy('last_name')"
          @input="updateField('last_name', $event.target.value)"
        />
        <p v-if="getFieldError('last_name')" :id="getErrorId('last_name')" class="mt-1 text-xs text-danger">{{ getFieldError('last_name') }}</p>
      </div>
      <div>
        <label :for="getFieldId('first_name')" class="mb-1 block text-sm font-semibold text-ink">First name</label>
        <input
          :id="getFieldId('first_name')"
          type="text"
          autocomplete="off"
          :maxlength="NAME_MAX_LENGTH"
          :value="modelValue.first_name"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('first_name'))"
          :aria-describedby="getDescribedBy('first_name')"
          @input="updateField('first_name', $event.target.value)"
        />
        <p v-if="getFieldError('first_name')" :id="getErrorId('first_name')" class="mt-1 text-xs text-danger">{{ getFieldError('first_name') }}</p>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('middle_name')" class="mb-1 block text-sm font-semibold text-ink">Middle name <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('middle_name')"
          type="text"
          autocomplete="off"
          :maxlength="NAME_MAX_LENGTH"
          :value="modelValue.middle_name"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('middle_name'))"
          :aria-describedby="getDescribedBy('middle_name')"
          @input="updateField('middle_name', $event.target.value)"
        />
        <p v-if="getFieldError('middle_name')" :id="getErrorId('middle_name')" class="mt-1 text-xs text-danger">{{ getFieldError('middle_name') }}</p>
      </div>
      <div>
        <label :for="getFieldId('suffix')" class="mb-1 block text-sm font-semibold text-ink">Suffix <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('suffix')"
          type="text"
          autocomplete="off"
          :maxlength="SUFFIX_MAX_LENGTH"
          :value="modelValue.suffix"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('suffix'))"
          :aria-describedby="getDescribedBy('suffix')"
          @input="updateField('suffix', $event.target.value)"
        />
        <p v-if="getFieldError('suffix')" :id="getErrorId('suffix')" class="mt-1 text-xs text-danger">{{ getFieldError('suffix') }}</p>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('sex')" class="mb-1 block text-sm font-semibold text-ink">Sex</label>
        <select
          :id="getFieldId('sex')"
          :value="modelValue.sex"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('sex'))"
          :aria-describedby="getDescribedBy('sex')"
          @change="updateField('sex', $event.target.value)"
        >
          <option value="">Choose…</option>
          <option v-for="option in SEX_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('sex')" :id="getErrorId('sex')" class="mt-1 text-xs text-danger">{{ getFieldError('sex') }}</p>
      </div>
      <div>
        <label :for="getFieldId('birth_date')" class="mb-1 block text-sm font-semibold text-ink">Birth date <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('birth_date')"
          type="date"
          :value="modelValue.birth_date"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('birth_date'))"
          :aria-describedby="getDescribedBy('birth_date')"
          @input="updateField('birth_date', $event.target.value)"
        />
        <p v-if="getFieldError('birth_date')" :id="getErrorId('birth_date')" class="mt-1 text-xs text-danger">{{ getFieldError('birth_date') }}</p>
      </div>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('civil_status')" class="mb-1 block text-sm font-semibold text-ink">Civil status <span class="font-normal text-ink-muted">(optional)</span></label>
        <select
          :id="getFieldId('civil_status')"
          :value="modelValue.civil_status"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('civil_status'))"
          :aria-describedby="getDescribedBy('civil_status')"
          @change="updateField('civil_status', $event.target.value)"
        >
          <option value="">Not set</option>
          <option v-for="option in CIVIL_STATUS_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
        </select>
        <p v-if="getFieldError('civil_status')" :id="getErrorId('civil_status')" class="mt-1 text-xs text-danger">{{ getFieldError('civil_status') }}</p>
      </div>
      <div>
        <label :for="getFieldId('contact')" class="mb-1 block text-sm font-semibold text-ink">Contact <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('contact')"
          type="text"
          autocomplete="off"
          :maxlength="CONTACT_MAX_LENGTH"
          inputmode="tel"
          :value="modelValue.contact"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('contact'))"
          :aria-describedby="getDescribedBy('contact')"
          @input="updateField('contact', $event.target.value)"
        />
        <p v-if="getFieldError('contact')" :id="getErrorId('contact')" class="mt-1 text-xs text-danger">{{ getFieldError('contact') }}</p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('personal_email')" class="mb-1 block text-sm font-semibold text-ink">Personal email <span class="font-normal text-ink-muted">(optional)</span></label>
      <input
        :id="getFieldId('personal_email')"
        type="email"
        autocomplete="off"
        :maxlength="PERSONAL_EMAIL_MAX_LENGTH"
        :value="modelValue.personal_email"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('personal_email'))"
        :aria-describedby="getDescribedBy('personal_email')"
        @input="updateField('personal_email', $event.target.value)"
      />
      <p v-if="getFieldError('personal_email')" :id="getErrorId('personal_email')" class="mt-1 text-xs text-danger">{{ getFieldError('personal_email') }}</p>
    </div>

    <div>
      <label :for="getFieldId('address')" class="mb-1 block text-sm font-semibold text-ink">Address <span class="font-normal text-ink-muted">(optional)</span></label>
      <textarea
        :id="getFieldId('address')"
        rows="2"
        :maxlength="ADDRESS_MAX_LENGTH"
        :value="modelValue.address"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('address'))"
        :aria-describedby="getDescribedBy('address')"
        @input="updateField('address', $event.target.value)"
      ></textarea>
      <p v-if="getFieldError('address')" :id="getErrorId('address')" class="mt-1 text-xs text-danger">{{ getFieldError('address') }}</p>
    </div>

    <div class="grid gap-3 sm:grid-cols-2">
      <div>
        <label :for="getFieldId('emergency_contact_name')" class="mb-1 block text-sm font-semibold text-ink">Emergency contact <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('emergency_contact_name')"
          type="text"
          autocomplete="off"
          :maxlength="EMERGENCY_NAME_MAX_LENGTH"
          :value="modelValue.emergency_contact_name"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('emergency_contact_name'))"
          :aria-describedby="getDescribedBy('emergency_contact_name')"
          @input="updateField('emergency_contact_name', $event.target.value)"
        />
        <p v-if="getFieldError('emergency_contact_name')" :id="getErrorId('emergency_contact_name')" class="mt-1 text-xs text-danger">{{ getFieldError('emergency_contact_name') }}</p>
      </div>
      <div>
        <label :for="getFieldId('emergency_contact_relationship')" class="mb-1 block text-sm font-semibold text-ink">Relationship <span class="font-normal text-ink-muted">(optional)</span></label>
        <input
          :id="getFieldId('emergency_contact_relationship')"
          type="text"
          autocomplete="off"
          :maxlength="EMERGENCY_RELATIONSHIP_MAX_LENGTH"
          :value="modelValue.emergency_contact_relationship"
          :class="INPUT_CLASS"
          :disabled="isDisabled"
          :aria-invalid="Boolean(getFieldError('emergency_contact_relationship'))"
          :aria-describedby="getDescribedBy('emergency_contact_relationship')"
          @input="updateField('emergency_contact_relationship', $event.target.value)"
        />
        <p v-if="getFieldError('emergency_contact_relationship')" :id="getErrorId('emergency_contact_relationship')" class="mt-1 text-xs text-danger">{{ getFieldError('emergency_contact_relationship') }}</p>
      </div>
    </div>

    <div>
      <label :for="getFieldId('emergency_contact_number')" class="mb-1 block text-sm font-semibold text-ink">Emergency number <span class="font-normal text-ink-muted">(optional)</span></label>
      <input
        :id="getFieldId('emergency_contact_number')"
        type="text"
        autocomplete="off"
        :maxlength="EMERGENCY_NUMBER_MAX_LENGTH"
        inputmode="tel"
        :value="modelValue.emergency_contact_number"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('emergency_contact_number'))"
        :aria-describedby="getDescribedBy('emergency_contact_number')"
        @input="updateField('emergency_contact_number', $event.target.value)"
      />
      <p v-if="getFieldError('emergency_contact_number')" :id="getErrorId('emergency_contact_number')" class="mt-1 text-xs text-danger">{{ getFieldError('emergency_contact_number') }}</p>
    </div>
  </div>
</template>
