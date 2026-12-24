import { CHOOSE_MESSAGE, REQUIRED_MESSAGE } from '@/utils/hrEmployeeForm.js'
import { ONBOARDING_ITEM_KIND_OPTIONS } from '@/utils/onboardingDisplay.js'
import { toIdText, toRecordId } from '@/utils/sectionForm.js'

export const TEMPLATE_NAME_MAX_LENGTH = 100
export const ITEM_LABEL_MAX_LENGTH = 150
export const TEMPLATE_ITEMS_MIN = 1
export const TEMPLATE_ITEMS_MAX = 50
const KIND_DOCUMENT = 'document'
const ITEMS_MESSAGE = `Add between ${TEMPLATE_ITEMS_MIN} and ${TEMPLATE_ITEMS_MAX} items.`

// renderable error keys; a trailing * matches every key with that prefix
export const TEMPLATE_FIELD_KEYS = Object.freeze(['name', 'items', 'items.*'])

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function createBlankItem() {
  return { label: '', kind: KIND_DOCUMENT, hr_document_type_id: '' }
}

function buildLengthMessage(maxLength) {
  return `Must be ${maxLength} characters or fewer.`
}

export function createOnboardingTemplateForm() {
  return { name: '', items: [createBlankItem()] }
}

export function buildFormFromTemplate(template) {
  if (template === null || typeof template !== 'object') return createOnboardingTemplateForm()
  const sortedItems = [...(template.items ?? [])].sort((firstItem, secondItem) => firstItem.sort_order - secondItem.sort_order)
  return {
    name: template.name ?? '',
    items: sortedItems.map((item) => ({
      label: item.label ?? '',
      kind: item.kind ?? KIND_DOCUMENT,
      hr_document_type_id: toIdText(item.document_type?.id),
    })),
  }
}

export function addTemplateItem(templateForm) {
  if (templateForm.items.length >= TEMPLATE_ITEMS_MAX) return templateForm
  return { ...templateForm, items: [...templateForm.items, createBlankItem()] }
}

export function removeTemplateItem(templateForm, itemIndex) {
  if (templateForm.items.length <= TEMPLATE_ITEMS_MIN) return templateForm
  return { ...templateForm, items: templateForm.items.filter((_item, index) => index !== itemIndex) }
}

function findItemErrors(templateItem, itemIndex) {
  const itemErrors = {}
  const labelText = toText(templateItem.label)
  const isKnownKind = ONBOARDING_ITEM_KIND_OPTIONS.some((option) => option.value === templateItem.kind)
  if (labelText === '') itemErrors[`items.${itemIndex}.label`] = [REQUIRED_MESSAGE]
  if (labelText.length > ITEM_LABEL_MAX_LENGTH) itemErrors[`items.${itemIndex}.label`] = [buildLengthMessage(ITEM_LABEL_MAX_LENGTH)]
  if (!isKnownKind) itemErrors[`items.${itemIndex}.kind`] = [CHOOSE_MESSAGE]
  if (templateItem.kind === KIND_DOCUMENT && toRecordId(templateItem.hr_document_type_id) === null) {
    itemErrors[`items.${itemIndex}.hr_document_type_id`] = [CHOOSE_MESSAGE]
  }
  return itemErrors
}

export function findOnboardingTemplateErrors(templateForm) {
  const templateErrors = {}
  const nameText = toText(templateForm.name)
  if (nameText === '') templateErrors.name = [REQUIRED_MESSAGE]
  if (nameText.length > TEMPLATE_NAME_MAX_LENGTH) templateErrors.name = [buildLengthMessage(TEMPLATE_NAME_MAX_LENGTH)]
  const itemCount = templateForm.items.length
  if (itemCount < TEMPLATE_ITEMS_MIN || itemCount > TEMPLATE_ITEMS_MAX) templateErrors.items = [ITEMS_MESSAGE]
  const itemErrorList = templateForm.items.map(findItemErrors)
  return Object.assign(templateErrors, ...itemErrorList)
}

export function buildOnboardingTemplatePayload(templateForm) {
  return {
    name: toText(templateForm.name),
    items: templateForm.items.map((templateItem) => ({
      label: toText(templateItem.label),
      kind: templateItem.kind,
      hr_document_type_id: templateItem.kind === KIND_DOCUMENT ? toRecordId(templateItem.hr_document_type_id) : null,
    })),
  }
}
