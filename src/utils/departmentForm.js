import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const DEPARTMENT_NAME_MAX_LENGTH = 150
export const DEPARTMENT_CODE_MAX_LENGTH = 20
export const NAME_REQUIRED_MESSAGE = 'Name is required.'
export const NAME_TOO_LONG_MESSAGE = `Name must be ${DEPARTMENT_NAME_MAX_LENGTH} characters or fewer.`
export const CODE_TOO_LONG_MESSAGE = `Code must be ${DEPARTMENT_CODE_MAX_LENGTH} characters or fewer.`

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createEmptyDepartmentForm() {
  return { name: '', code: '', head_employee_id: '' }
}

export function buildFormFromDepartment(department) {
  if (department === null || typeof department !== 'object') return createEmptyDepartmentForm()
  return {
    name: department.name ?? '',
    code: department.code ?? '',
    head_employee_id: toIdText(department.head?.id),
  }
}

export function findDepartmentFormErrors(formValues) {
  const departmentErrors = {}
  const nameText = toText(formValues?.name)
  if (nameText === '') departmentErrors.name = [NAME_REQUIRED_MESSAGE]
  if (nameText.length > DEPARTMENT_NAME_MAX_LENGTH) departmentErrors.name = [NAME_TOO_LONG_MESSAGE]
  if (toText(formValues?.code).length > DEPARTMENT_CODE_MAX_LENGTH) departmentErrors.code = [CODE_TOO_LONG_MESSAGE]
  return departmentErrors
}

export function buildDepartmentPayload(formValues) {
  const codeText = toText(formValues.code)
  return {
    name: toText(formValues.name),
    code: codeText === '' ? null : codeText,
    head_employee_id: toRecordId(formValues.head_employee_id),
  }
}
