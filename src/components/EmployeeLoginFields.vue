<script setup>
import { EMPLOYEE_ROLE_OPTIONS, toggleRole } from '@/utils/employeeForm.js'
import { EMAIL_MAX_LENGTH } from '@/utils/employeeLoginForm.js'

const FIELD_ID_PREFIX = 'employee-login-'
const EMAIL_HINT = 'Leave the email as is to use the personal email on file.'
const EMAIL_HINT_ID = `${FIELD_ID_PREFIX}email-hint`
const EMAIL_ERROR_ID = `${FIELD_ID_PREFIX}email-error`
const ROLES_ERROR_ID = `${FIELD_ID_PREFIX}roles-error`
const INPUT_CLASS =
  'w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:bg-page'
const CHECKBOX_CLASS =
  'size-4 rounded-sm border-line accent-accent focus-visible:outline-hidden focus-visible:ring-2 ring-focus ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60'

const props = defineProps({
  modelValue: { type: Object, required: true },
  fieldErrors: { type: Object, default: () => ({}) },
  isDisabled: { type: Boolean, default: false },
  roleOptions: { type: Array, default: () => EMPLOYEE_ROLE_OPTIONS },
  canGrantRoles: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

function updateField(fieldKey, fieldValue) {
  emit('update:modelValue', { ...props.modelValue, [fieldKey]: fieldValue })
}

function getFieldError(fieldKey) {
  return props.fieldErrors[fieldKey]?.[0] ?? ''
}

function isRoleChecked(roleValue) {
  return Array.isArray(props.modelValue.roles) && props.modelValue.roles.includes(roleValue)
}

function toggleRoleSelection(roleValue) {
  updateField('roles', toggleRole(props.modelValue.roles, roleValue))
}

function getEmailDescribedBy() {
  return getFieldError('email') ? `${EMAIL_HINT_ID} ${EMAIL_ERROR_ID}` : EMAIL_HINT_ID
}
</script>

<template>
  <div class="space-y-4">
    <div>
      <label :for="`${FIELD_ID_PREFIX}email`" class="mb-1 block text-sm font-semibold text-ink">Email</label>
      <input
        :id="`${FIELD_ID_PREFIX}email`"
        type="email"
        autocomplete="off"
        :maxlength="EMAIL_MAX_LENGTH"
        :value="modelValue.email"
        :class="INPUT_CLASS"
        :disabled="isDisabled"
        :aria-invalid="Boolean(getFieldError('email'))"
        :aria-describedby="getEmailDescribedBy()"
        @input="updateField('email', $event.target.value)"
      />
      <p :id="EMAIL_HINT_ID" class="mt-1 text-xs text-ink-muted">{{ EMAIL_HINT }}</p>
      <p v-if="getFieldError('email')" :id="EMAIL_ERROR_ID" class="mt-1 text-xs text-danger">{{ getFieldError('email') }}</p>
    </div>

    <fieldset v-if="canGrantRoles" :aria-describedby="getFieldError('roles') ? ROLES_ERROR_ID : undefined">
      <legend class="mb-1 text-sm font-semibold text-ink">Roles</legend>
      <div class="flex flex-wrap gap-4">
        <label v-for="option in roleOptions" :key="option.value" class="inline-flex items-center gap-2 text-sm text-ink">
          <input
            type="checkbox"
            :class="CHECKBOX_CLASS"
            :checked="isRoleChecked(option.value)"
            :disabled="isDisabled"
            @change="toggleRoleSelection(option.value)"
          />
          {{ option.label }}
        </label>
      </div>
      <p v-if="getFieldError('roles')" :id="ROLES_ERROR_ID" class="mt-1 text-xs text-danger">{{ getFieldError('roles') }}</p>
    </fieldset>
  </div>
</template>
