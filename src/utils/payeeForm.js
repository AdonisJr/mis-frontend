import { INACTIVE_SUFFIX, listAccountOptions } from '@/utils/journalEntryDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export { INACTIVE_SUFFIX }

export const PAYEE_FIELD_LABELS = Object.freeze({
  name: 'Name',
  tin: 'TIN',
  address: 'Address',
  contact_no: 'Contact no.',
  email: 'Email',
  default_expense_account_id: 'Default expense account',
})

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const NAME_REQUIRED_MESSAGE = 'Enter the payee name.'
const EMAIL_INVALID_MESSAGE = 'Enter a valid email address.'

function toTrimmedText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function toNullableText(fieldValue) {
  const trimmedText = toTrimmedText(fieldValue)
  return trimmedText === '' ? null : trimmedText
}

export function createEmptyPayeeForm() {
  return { name: '', tin: '', address: '', contactNo: '', email: '', defaultExpenseAccountId: '' }
}

export function buildFormFromPayee(payee) {
  if (payee === null || typeof payee !== 'object') return createEmptyPayeeForm()
  return {
    name: payee.name ?? '',
    tin: payee.tin ?? '',
    address: payee.address ?? '',
    contactNo: payee.contact_no ?? '',
    email: payee.email ?? '',
    defaultExpenseAccountId: toIdText(payee.default_expense_account?.id),
  }
}

export function findPayeeFormErrors(payeeForm) {
  const formErrors = {}
  const emailText = toTrimmedText(payeeForm?.email)
  if (toTrimmedText(payeeForm?.name) === '') formErrors.name = [NAME_REQUIRED_MESSAGE]
  if (emailText !== '' && !EMAIL_PATTERN.test(emailText)) formErrors.email = [EMAIL_INVALID_MESSAGE]
  return formErrors
}

export function buildPayeePayload(payeeForm) {
  return {
    name: toTrimmedText(payeeForm?.name),
    tin: toNullableText(payeeForm?.tin),
    address: toNullableText(payeeForm?.address),
    contact_no: toNullableText(payeeForm?.contactNo),
    email: toNullableText(payeeForm?.email),
    default_expense_account_id: toRecordId(payeeForm?.defaultExpenseAccountId),
  }
}

export function listDefaultExpenseAccountOptions(expenseAccounts, currentAccount) {
  const accountList = Array.isArray(expenseAccounts) ? expenseAccounts : []
  const isCurrentMissing =
    currentAccount !== null &&
    typeof currentAccount === 'object' &&
    !accountList.some((account) => account.id === currentAccount.id)
  return listAccountOptions(isCurrentMissing ? [...accountList, currentAccount] : accountList)
}
