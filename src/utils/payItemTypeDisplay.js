import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { normalizeSearchText } from '@/utils/studentSearch.js'

function freezeEntries(entries) {
  return Object.freeze(entries.map((entry) => Object.freeze(entry)))
}

// mirrors be PayItemType kinds
export const KIND_EARNING = 'earning'
export const KIND_DEDUCTION = 'deduction'
export const PAY_ITEM_KIND_OPTIONS = freezeEntries([
  { value: KIND_EARNING, label: 'Earning' },
  { value: KIND_DEDUCTION, label: 'Deduction' },
])
// mirrors be PayItemType::TAXABLE values
export const TAXABLE_OPTIONS = freezeEntries([
  { value: 'yes', label: 'Taxable' },
  { value: 'no', label: 'Non-taxable' },
  { value: 'de_minimis', label: 'De minimis' },
])
// mirrors the account types be accepts per kind
export const ACCOUNT_TYPES_BY_KIND = Object.freeze({
  [KIND_EARNING]: Object.freeze(['expense']),
  [KIND_DEDUCTION]: Object.freeze(['asset', 'liability']),
})

export const PAY_ITEM_TYPE_COLUMNS = freezeEntries([
  { key: 'code', label: 'Code' },
  { key: 'name', label: 'Name' },
  { key: 'kind', label: 'Kind' },
  { key: 'taxable', label: 'Taxable' },
  { key: 'thirteenth', label: '13th month' },
  { key: 'bases', label: 'Contribution base' },
  { key: 'account', label: 'GL account' },
])

export const SYSTEM_CHIP = Object.freeze({ label: 'System', colorClass: 'bg-neutral-soft text-neutral' })

const BASE_LABELS = Object.freeze([
  { flag: 'is_sss_base', label: 'SSS' },
  { flag: 'is_philhealth_base', label: 'PhilHealth' },
  { flag: 'is_pagibig_base', label: 'Pag-IBIG' },
])
const BASE_SEPARATOR = ' · '
const ACCOUNT_SEPARATOR = ' · '
const OPTION_LABEL_SEPARATOR = ' · '

function findOptionLabel(options, optionValue) {
  const matchedOption = options.find((option) => option.value === optionValue)
  return matchedOption ? matchedOption.label : NO_VALUE_LABEL
}

export function getKindLabel(kind) {
  return findOptionLabel(PAY_ITEM_KIND_OPTIONS, kind)
}

export function getTaxableLabel(taxable) {
  return findOptionLabel(TAXABLE_OPTIONS, taxable)
}

export function formatContributionBases(payItemType) {
  const baseTexts = BASE_LABELS.filter((base) => payItemType?.[base.flag] === true).map((base) => base.label)
  return baseTexts.length === 0 ? NO_VALUE_LABEL : baseTexts.join(BASE_SEPARATOR)
}

export function formatAccountLabel(account) {
  if (account === null || typeof account !== 'object') return NO_VALUE_LABEL
  return `${account.code}${ACCOUNT_SEPARATOR}${account.name}`
}

export function listAccountOptionsForKind(accounts, kind) {
  const allowedTypes = ACCOUNT_TYPES_BY_KIND[kind]
  if (!Array.isArray(accounts) || !allowedTypes) return []
  return accounts
    .filter((account) => allowedTypes.includes(account.type))
    .map((account) => ({ value: String(account.id), label: formatAccountLabel(account) }))
}

export function canDeletePayItemType(payItemType) {
  return payItemType?.is_system !== true && payItemType?.is_used === false
}

export function listLoanTypeOptions(payItemTypes) {
  if (!Array.isArray(payItemTypes)) return []
  return payItemTypes.filter((payItemType) => payItemType.is_loan_eligible === true)
}

export function listRecurringTypeOptions(payItemTypes) {
  if (!Array.isArray(payItemTypes)) return []
  return payItemTypes.filter((payItemType) => payItemType.is_system !== true)
}

export function buildPayItemTypeOptionLabel(payItemType) {
  return `${getKindLabel(payItemType?.kind)}${OPTION_LABEL_SEPARATOR}${payItemType?.name ?? NO_VALUE_LABEL}`
}

export function buildPayItemTypeDeleteMessage(payItemType) {
  return `Delete ${payItemType?.name}? This cannot be undone.`
}

export function buildPayItemTypeListParams(typeFilters) {
  const listParams = {}
  const normalizedSearch = normalizeSearchText(typeFilters?.search)
  const isKnownKind = PAY_ITEM_KIND_OPTIONS.some((option) => option.value === typeFilters?.kind)
  if (normalizedSearch !== '') listParams.search = normalizedSearch
  if (isKnownKind) listParams.kind = typeFilters.kind
  return listParams
}
