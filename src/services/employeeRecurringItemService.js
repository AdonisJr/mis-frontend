import http from '@/services/http.js'

const HR_EMPLOYEES_PATH = '/hr/employees'
const RECURRING_ITEMS_PATH = '/hr/recurring-items'
const RECURRING_ITEMS_SEGMENT = '/recurring-items'
const INVALID_EMPLOYEE_ID_MESSAGE = 'A valid employee id is required.'
const INVALID_ITEM_ID_MESSAGE = 'A valid recurring item id is required.'

function assertRecordId(recordId, message) {
  if (Number.isInteger(recordId) && recordId > 0) return
  throw new Error(message)
}

function buildEmployeeItemsPath(employeeId) {
  assertRecordId(employeeId, INVALID_EMPLOYEE_ID_MESSAGE)
  return `${HR_EMPLOYEES_PATH}/${employeeId}${RECURRING_ITEMS_SEGMENT}`
}

function buildItemPath(itemId) {
  assertRecordId(itemId, INVALID_ITEM_ID_MESSAGE)
  return `${RECURRING_ITEMS_PATH}/${itemId}`
}

export async function fetchRecurringItems(employeeId) {
  const response = await http.get(buildEmployeeItemsPath(employeeId))
  return response.data
}

export async function createRecurringItem(employeeId, itemPayload) {
  const response = await http.post(buildEmployeeItemsPath(employeeId), itemPayload)
  return response.data
}

export async function updateRecurringItem(itemId, itemPayload) {
  const response = await http.put(buildItemPath(itemId), itemPayload)
  return response.data
}

export async function deleteRecurringItem(itemId) {
  const response = await http.delete(buildItemPath(itemId))
  return response.data
}
