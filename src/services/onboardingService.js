import http from '@/services/http.js'

const ONBOARDING_TEMPLATES_PATH = '/hr/onboarding-templates'
const DEFAULT_SEGMENT = '/default'
const ONBOARDING_CHECKLISTS_PATH = '/hr/onboarding-checklists'
const HR_EMPLOYEES_PATH = '/hr/employees'
const ONBOARDING_CHECKLIST_SEGMENT = '/onboarding-checklist'
const CHECKLIST_ITEMS_PATH = '/hr/onboarding-checklist-items'
const INVALID_RECORD_ID_MESSAGE = 'A valid record id is required.'
const INVALID_IS_DONE_MESSAGE = 'is_done must be a boolean.'

function buildRecordPath(basePath, recordId) {
  if (!Number.isInteger(recordId) || recordId <= 0) throw new Error(INVALID_RECORD_ID_MESSAGE)
  return `${basePath}/${recordId}`
}

export async function fetchOnboardingTemplates() {
  const response = await http.get(ONBOARDING_TEMPLATES_PATH)
  return response.data
}

export async function createOnboardingTemplate(templatePayload) {
  const response = await http.post(ONBOARDING_TEMPLATES_PATH, templatePayload)
  return response.data
}

export async function updateOnboardingTemplate(templateId, templatePayload) {
  const response = await http.put(buildRecordPath(ONBOARDING_TEMPLATES_PATH, templateId), templatePayload)
  return response.data
}

export async function setDefaultOnboardingTemplate(templateId) {
  const response = await http.put(buildRecordPath(ONBOARDING_TEMPLATES_PATH, templateId) + DEFAULT_SEGMENT)
  return response.data
}

export async function deleteOnboardingTemplate(templateId) {
  const response = await http.delete(buildRecordPath(ONBOARDING_TEMPLATES_PATH, templateId))
  return response.data
}

export async function fetchOnboardingChecklists(listParams) {
  const response = await http.get(ONBOARDING_CHECKLISTS_PATH, { params: listParams })
  return response.data
}

export async function fetchEmployeeOnboardingChecklist(employeeId) {
  const response = await http.get(buildRecordPath(HR_EMPLOYEES_PATH, employeeId) + ONBOARDING_CHECKLIST_SEGMENT)
  return response.data
}

export async function createEmployeeOnboardingChecklist(employeeId, templateId) {
  const checklistPath = buildRecordPath(HR_EMPLOYEES_PATH, employeeId) + ONBOARDING_CHECKLIST_SEGMENT
  const response = await http.post(checklistPath, { onboarding_template_id: templateId })
  return response.data
}

export async function updateOnboardingChecklistItem(itemId, isDone) {
  const itemPath = buildRecordPath(CHECKLIST_ITEMS_PATH, itemId)
  if (typeof isDone !== 'boolean') throw new Error(INVALID_IS_DONE_MESSAGE)
  const response = await http.put(itemPath, { is_done: isDone })
  return response.data
}
