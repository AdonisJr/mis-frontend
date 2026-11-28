import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import {
  MOBILE_ACCOUNT_ACTION_DEACTIVATE,
  MOBILE_ACCOUNT_ACTION_REACTIVATE,
  MOBILE_ACCOUNT_ACTION_RESET,
} from '@/utils/mobileAccountDisplay.js'
import { isValidMobileNumber } from '@/utils/parentForm.js'

export const PARENT_SLIP_TITLE = 'MIS app — parent login slip'
export const PARENT_SLIP_INSTRUCTIONS = Object.freeze([
  'Install the MIS student app on your phone.',
  'Log in with your mobile number as the username and the temporary password on this slip.',
  'You must change this password the first time you log in.',
])

const MOBILE_GROUPS_PATTERN = /^(\d{4})(\d{3})(\d{4})$/
const MOBILE_GROUPS_REPLACEMENT = '$1 $2 $3'
const CHILDREN_SEPARATOR = '; '

export function formatMobileNumber(mobileNumber) {
  if (typeof mobileNumber !== 'string' || mobileNumber.trim() === '') return NO_VALUE_LABEL
  if (!isValidMobileNumber(mobileNumber)) return mobileNumber
  return mobileNumber.replace(MOBILE_GROUPS_PATTERN, MOBILE_GROUPS_REPLACEMENT)
}

const CONFIRM_BUILDERS = Object.freeze({
  [MOBILE_ACCOUNT_ACTION_RESET]: (who) => ({
    title: 'Reset parent password',
    message: `Give ${who} a new temporary password? The old password stops working and the parent is signed out of the app.`,
    confirmLabel: 'Reset password',
    isDestructive: false,
  }),
  [MOBILE_ACCOUNT_ACTION_DEACTIVATE]: (who) => ({
    title: 'Deactivate parent account',
    message: `Deactivate the parent account of ${who}? The parent is signed out and cannot log in until it is reactivated.`,
    confirmLabel: 'Deactivate',
    isDestructive: true,
  }),
  [MOBILE_ACCOUNT_ACTION_REACTIVATE]: (who) => ({
    title: 'Reactivate parent account',
    message: `Reactivate the parent account of ${who}? The parent can log in again with the current password.`,
    confirmLabel: 'Reactivate',
    isDestructive: false,
  }),
})

export function buildParentAccountConfirm(action, parent) {
  const confirmBuilder = CONFIRM_BUILDERS[action]
  if (!confirmBuilder || !parent) return null
  return confirmBuilder(`${parent.name} (${formatMobileNumber(parent.mobile_number)})`)
}

export function buildUnlinkConfirmMessage(linkedParent, studentName) {
  return `Unlink ${linkedParent.name} (${linkedParent.relationship}) from ${studentName}? The parent no longer sees this student in the app. The parent account stays.`
}

export function buildParentSlipRow(parent, temporaryPassword) {
  if (typeof temporaryPassword !== 'string' || temporaryPassword.trim() === '') return null
  return {
    key: `parent-${parent.id}`,
    name: parent.name,
    username: parent.mobile_number,
    temporaryPassword,
  }
}

export function buildParentSlipFieldLines(slipRow) {
  return [
    { label: 'Parent', value: slipRow.name },
    { label: 'Username (mobile number)', value: slipRow.username },
    { label: 'Temporary password', value: slipRow.temporaryPassword },
  ]
}

function formatLinkedChild(child) {
  return `${formatEnrollmentStudentName(child)} (${child.relationship})`
}

export function formatLinkedChildren(children) {
  if (!Array.isArray(children) || children.length === 0) return NO_VALUE_LABEL
  return children.map(formatLinkedChild).join(CHILDREN_SEPARATOR)
}
