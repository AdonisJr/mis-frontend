import { KIND_EARNING, PAY_ITEM_KIND_OPTIONS, TAXABLE_OPTIONS } from '@/utils/payItemTypeDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const PAY_ITEM_CODE_MAX_LENGTH = 20
export const PAY_ITEM_NAME_MAX_LENGTH = 100
// be validates regex:/^[A-Z0-9_]+$/ after the code is upper-cased
export const CODE_PATTERN = /^[A-Za-z0-9_]+$/

export const CODE_REQUIRED_MESSAGE = 'Code is required.'
export const CODE_TOO_LONG_MESSAGE = `Code must be ${PAY_ITEM_CODE_MAX_LENGTH} characters or fewer.`
export const CODE_FORMAT_MESSAGE = 'Use letters, digits and underscores only.'
export const NAME_REQUIRED_MESSAGE = 'Name is required.'
export const NAME_TOO_LONG_MESSAGE = `Name must be ${PAY_ITEM_NAME_MAX_LENGTH} characters or fewer.`
export const KIND_INVALID_MESSAGE = 'Choose a kind.'
export const TAXABLE_INVALID_MESSAGE = 'Choose a tax treatment.'
export const ACCOUNT_REQUIRED_MESSAGE = 'Choose a GL account.'

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

export function createEmptyPayItemTypeForm() {
  return {
    kind: KIND_EARNING,
    code: '',
    name: '',
    taxable: 'yes',
    is_thirteenth_month_basic: false,
    is_sss_base: false,
    is_philhealth_base: false,
    is_pagibig_base: false,
    account_id: '',
  }
}

export function buildFormFromPayItemType(payItemType) {
  if (payItemType === null || typeof payItemType !== 'object') return createEmptyPayItemTypeForm()
  return {
    kind: payItemType.kind ?? KIND_EARNING,
    code: payItemType.code ?? '',
    name: payItemType.name ?? '',
    taxable: payItemType.taxable ?? 'yes',
    is_thirteenth_month_basic: payItemType.is_thirteenth_month_basic === true,
    is_sss_base: payItemType.is_sss_base === true,
    is_philhealth_base: payItemType.is_philhealth_base === true,
    is_pagibig_base: payItemType.is_pagibig_base === true,
    account_id: toIdText(payItemType.account?.id),
  }
}

function findCodeErrors(typeForm) {
  const codeText = toText(typeForm?.code)
  if (codeText === '') return { code: [CODE_REQUIRED_MESSAGE] }
  if (codeText.length > PAY_ITEM_CODE_MAX_LENGTH) return { code: [CODE_TOO_LONG_MESSAGE] }
  return CODE_PATTERN.test(codeText) ? {} : { code: [CODE_FORMAT_MESSAGE] }
}

function findNameErrors(typeForm) {
  const nameText = toText(typeForm?.name)
  if (nameText === '') return { name: [NAME_REQUIRED_MESSAGE] }
  return nameText.length > PAY_ITEM_NAME_MAX_LENGTH ? { name: [NAME_TOO_LONG_MESSAGE] } : {}
}

function findChoiceErrors(typeForm) {
  const choiceErrors = {}
  if (!PAY_ITEM_KIND_OPTIONS.some((option) => option.value === typeForm?.kind)) choiceErrors.kind = [KIND_INVALID_MESSAGE]
  if (!TAXABLE_OPTIONS.some((option) => option.value === typeForm?.taxable)) choiceErrors.taxable = [TAXABLE_INVALID_MESSAGE]
  if (toRecordId(typeForm?.account_id) === null) choiceErrors.account_id = [ACCOUNT_REQUIRED_MESSAGE]
  return choiceErrors
}

export function findPayItemTypeFormErrors(typeForm) {
  return { ...findCodeErrors(typeForm), ...findNameErrors(typeForm), ...findChoiceErrors(typeForm) }
}

export function applyKindChange(typeForm, accountOptionsForKind) {
  const isAccountListed = accountOptionsForKind.some((option) => option.value === typeForm.account_id)
  return { ...typeForm, account_id: isAccountListed ? typeForm.account_id : '' }
}

export function buildPayItemTypePayload(typeForm) {
  return {
    kind: typeForm.kind,
    code: toText(typeForm.code).toUpperCase(),
    name: toText(typeForm.name),
    taxable: typeForm.taxable,
    is_thirteenth_month_basic: typeForm.is_thirteenth_month_basic === true,
    is_sss_base: typeForm.is_sss_base === true,
    is_philhealth_base: typeForm.is_philhealth_base === true,
    is_pagibig_base: typeForm.is_pagibig_base === true,
    account_id: toRecordId(typeForm.account_id),
  }
}
