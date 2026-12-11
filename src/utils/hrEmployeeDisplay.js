import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

function freezeOptions(options) {
  return Object.freeze(options.map((option) => Object.freeze(option)))
}

function freezeColumns(columns) {
  return Object.freeze(columns.map((column) => Object.freeze(column)))
}

// the option catalogs below mirror the backend Employee constants
export const SEX_OPTIONS = freezeOptions([
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
])
export const CIVIL_STATUS_OPTIONS = freezeOptions([
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'widowed', label: 'Widowed' },
  { value: 'separated', label: 'Separated' },
])
export const EMPLOYMENT_TYPE_OPTIONS = freezeOptions([
  { value: 'regular', label: 'Regular' },
  { value: 'probationary', label: 'Probationary' },
  { value: 'contractual', label: 'Contractual' },
  { value: 'part_time', label: 'Part time' },
])
export const EMPLOYMENT_STATUS_OPTIONS = freezeOptions([
  { value: 'active', label: 'Active' },
  { value: 'on_leave', label: 'On leave' },
  { value: 'separated', label: 'Separated' },
])
export const PAY_BASIS_OPTIONS = freezeOptions([
  { value: 'monthly', label: 'Monthly' },
  { value: 'daily', label: 'Daily' },
  { value: 'hourly', label: 'Hourly' },
])
export const PAYMENT_METHOD_OPTIONS = freezeOptions([
  { value: 'bank', label: 'Bank' },
  { value: 'cash', label: 'Cash' },
  { value: 'check', label: 'Check' },
])

export const HR_EMPLOYEE_COLUMNS = freezeColumns([
  { key: 'employee_no', label: 'Employee no.' },
  { key: 'name', label: 'Name' },
  { key: 'department', label: 'Department' },
  { key: 'position', label: 'Position' },
  { key: 'employment_type', label: 'Type' },
  { key: 'employment_status', label: 'Status' },
])

export const SEPARATED_STATUS = 'separated'
const RATE_UNITS = Object.freeze({ monthly: 'month', daily: 'day', hourly: 'hour' })
const NAME_SEPARATOR = ' '
const ACTIVE_CHIP = Object.freeze({ label: 'Active', colorClass: 'bg-success-soft text-success' })
const ON_LEAVE_CHIP = Object.freeze({ label: 'On leave', colorClass: 'bg-warning-soft text-warning' })
const SEPARATED_CHIP = Object.freeze({ label: 'Separated', colorClass: 'bg-neutral-soft text-neutral' })

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

function isFilledText(fieldValue) {
  return typeof fieldValue === 'string' && fieldValue.trim() !== ''
}

function toDisplayText(fieldValue) {
  return isFilledText(fieldValue) ? fieldValue : NO_VALUE_LABEL
}

function toDisplayDate(isoDate) {
  return isFilledText(isoDate) ? formatDisplayDate(isoDate) : NO_VALUE_LABEL
}

export function formatEmployeeName(nameRecord) {
  if (!isRecordObject(nameRecord)) return ''
  const givenName = [nameRecord.first_name, nameRecord.middle_name, nameRecord.suffix]
    .filter(isFilledText)
    .join(NAME_SEPARATOR)
  const lastName = isFilledText(nameRecord.last_name) ? nameRecord.last_name : ''
  if (lastName === '') return givenName
  return givenName === '' ? lastName : `${lastName}, ${givenName}`
}

export function isSeparatedEmployee(employee) {
  return employee?.employment_status === SEPARATED_STATUS
}

export function getOptionLabel(options, optionValue) {
  const matchedOption = options.find((option) => option.value === optionValue)
  if (matchedOption) return matchedOption.label
  return isFilledText(optionValue) ? optionValue : NO_VALUE_LABEL
}

export function getEmploymentStatusChip(status) {
  if (status === 'active') return ACTIVE_CHIP
  if (status === 'on_leave') return ON_LEAVE_CHIP
  return SEPARATED_CHIP
}

export function formatCurrentRate(currentRate) {
  if (!isRecordObject(currentRate)) return NO_VALUE_LABEL
  const rateText = formatPeso(currentRate.rate)
  const rateUnit = RATE_UNITS[currentRate.pay_basis]
  if (rateText === NO_VALUE_LABEL || rateUnit === undefined) return rateText
  return `${rateText} / ${rateUnit}`
}

export function buildPersonalRows(employee) {
  return [
    { label: 'Sex', value: getOptionLabel(SEX_OPTIONS, employee.sex) },
    { label: 'Birth date', value: toDisplayDate(employee.birth_date) },
    { label: 'Civil status', value: getOptionLabel(CIVIL_STATUS_OPTIONS, employee.civil_status) },
    { label: 'Address', value: toDisplayText(employee.address) },
    { label: 'Contact', value: toDisplayText(employee.contact) },
    { label: 'Personal email', value: toDisplayText(employee.personal_email) },
    { label: 'Emergency contact', value: toDisplayText(employee.emergency_contact_name) },
    { label: 'Emergency relationship', value: toDisplayText(employee.emergency_contact_relationship) },
    { label: 'Emergency number', value: toDisplayText(employee.emergency_contact_number) },
  ]
}

export function buildEmploymentRows(employee) {
  return [
    { label: 'Department', value: toDisplayText(employee.department?.name) },
    { label: 'Position', value: toDisplayText(employee.position?.title) },
    { label: 'Employment type', value: getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, employee.employment_type) },
    { label: 'Status', value: getOptionLabel(EMPLOYMENT_STATUS_OPTIONS, employee.employment_status) },
    { label: 'Hire date', value: toDisplayDate(employee.hire_date) },
    { label: 'Regularization date', value: toDisplayDate(employee.regularization_date) },
    { label: 'Separation date', value: toDisplayDate(employee.separation_date) },
    { label: 'Separation reason', value: toDisplayText(employee.separation_reason) },
  ]
}

export function buildPayRows(employee) {
  return [
    { label: 'Pay basis', value: getOptionLabel(PAY_BASIS_OPTIONS, employee.pay_basis) },
    { label: 'Current rate', value: formatCurrentRate(employee.current_rate) },
    { label: 'Payment method', value: getOptionLabel(PAYMENT_METHOD_OPTIONS, employee.payment_method) },
    { label: 'Bank name', value: toDisplayText(employee.bank_name) },
    { label: 'Substituted filing', value: employee.is_substituted_filing === true ? 'Yes' : 'No' },
    { label: 'Minimum wage earner', value: employee.is_minimum_wage_earner === true ? 'Yes' : 'No' },
  ]
}

export function buildEmployeeOptionLabel(employee) {
  return `${employee?.employee_no} — ${formatEmployeeName(employee)}`
}

export function buildEmployeeDeleteMessage(employee) {
  if (!isRecordObject(employee)) return ''
  return `Delete ${formatEmployeeName(employee)} (${employee.employee_no})? This cannot be undone.`
}

export function buildUnlinkMessage(employee) {
  if (!isRecordObject(employee)) return ''
  return `Unlink the login ${employee.user?.email ?? ''} from ${formatEmployeeName(employee)}? The user account is kept.`
}
