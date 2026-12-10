import { getStatusChip } from '@/utils/employeeDisplay.js'
import { INACTIVE_SUFFIX, formatAccountLabel } from '@/utils/journalEntryDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

export const PAYEE_COLUMNS = Object.freeze(
  [
    { key: 'name', label: 'Name' },
    { key: 'tin', label: 'TIN' },
    { key: 'default_expense_account', label: 'Default expense account' },
    { key: 'contact', label: 'Contact' },
    { key: 'is_active', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

const CONTACT_SEPARATOR = ' · '

function buildContactText(payee) {
  const contactParts = [payee.contact_no, payee.email].filter((part) => typeof part === 'string' && part !== '')
  return contactParts.length === 0 ? NO_VALUE_LABEL : contactParts.join(CONTACT_SEPARATOR)
}

function buildPayeeRow(payee) {
  return {
    key: payee.id,
    payee,
    name: payee.name,
    tinText: payee.tin || NO_VALUE_LABEL,
    accountText: payee.default_expense_account ? formatAccountLabel(payee.default_expense_account) : NO_VALUE_LABEL,
    contactText: buildContactText(payee),
    statusChip: getStatusChip(payee.is_active),
    canDelete: payee.is_used !== true,
  }
}

export function buildPayeeRows(payees) {
  if (!Array.isArray(payees)) return []
  return payees.map(buildPayeeRow)
}

export function buildPayeeDeactivateMessage(payee) {
  return `Deactivate ${payee?.name}? It can no longer be picked on new vouchers.`
}

export function buildPayeeReactivateMessage(payee) {
  return `Reactivate ${payee?.name}?`
}

export function buildPayeeDeleteMessage(payee) {
  return `Delete ${payee?.name}? This cannot be undone.`
}

function buildPayeeOption(payee) {
  return {
    name: payee.name,
    value: String(payee.id),
    label: payee.name + (payee.is_active === false ? INACTIVE_SUFFIX : ''),
  }
}

export function listPayeeOptions(payees, currentPayee) {
  const payeeList = Array.isArray(payees) ? payees : []
  const isCurrentMissing =
    currentPayee !== null && typeof currentPayee === 'object' && !payeeList.some((payee) => payee.id === currentPayee.id)
  const optionSource = isCurrentMissing ? [...payeeList, currentPayee] : payeeList
  return optionSource
    .map(buildPayeeOption)
    .sort((firstOption, secondOption) => firstOption.name.localeCompare(secondOption.name))
    .map(({ value, label }) => ({ value, label }))
}
