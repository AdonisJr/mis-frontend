import { REQUIRED_MESSAGE } from '@/utils/hrEmployeeForm.js'
import { formatCentsAsAmount, toCents } from '@/utils/moneyDisplay.js'
import { WEIGHT_TOTAL_HUNDREDTHS, computeWeightTotal } from '@/utils/performanceScore.js'
import { DEFAULT_SCALE_LABELS } from '@/utils/reviewTemplateDisplay.js'

export const TEMPLATE_NAME_MAX_LENGTH = 100
export const APPLIES_TO_MAX_LENGTH = 100
export const SCALE_LABEL_MAX_LENGTH = 50
export const SECTION_TITLE_MAX_LENGTH = 150
export const CRITERION_MAX_LENGTH = 500
export const COPY_NAME_MAX_LENGTH = 100
export const SECTIONS_MAX = 10
export const CRITERIA_MAX = 30
const SECTIONS_MIN = 1
const CRITERIA_MIN = 1
const MIN_WEIGHT_HUNDREDTHS = 1
const WEIGHT_MESSAGE = 'Enter a weight from 0.01 to 100.00.'
const SUM_MESSAGE = 'The criteria weights must total 100.'
const DUPLICATE_LABEL_MESSAGE = 'The five labels must be different.'
const SECTIONS_COUNT_MESSAGE = `Add between ${SECTIONS_MIN} and ${SECTIONS_MAX} sections.`

// renderable error keys; a trailing * matches every key with that prefix
export const REVIEW_TEMPLATE_FIELD_KEYS = Object.freeze([
  'name',
  'applies_to',
  'has_observations',
  'scale_labels',
  'scale_labels.*',
  'sections',
  'sections.*',
])
export const COPY_FIELD_KEYS = Object.freeze(['name'])

function toText(fieldValue) {
  if (fieldValue === null || fieldValue === undefined) return ''
  return String(fieldValue).trim()
}

function buildLengthMessage(maxLength) {
  return `Must be ${maxLength} characters or fewer.`
}

function createBlankCriterion() {
  return { description: '', weight: '' }
}

function createBlankSection() {
  return { title: '', criteria: [createBlankCriterion()] }
}

export function createReviewTemplateForm() {
  return {
    name: '',
    applies_to: '',
    has_observations: false,
    scale_labels: [...DEFAULT_SCALE_LABELS],
    sections: [createBlankSection()],
  }
}

function sortBySortOrder(records) {
  return [...(records ?? [])].sort((firstRecord, secondRecord) => firstRecord.sort_order - secondRecord.sort_order)
}

function buildSectionForm(section) {
  return {
    title: section.title ?? '',
    criteria: sortBySortOrder(section.criteria).map((criterion) => ({
      description: criterion.description ?? '',
      weight: String(criterion.weight ?? ''),
    })),
  }
}

export function buildFormFromReviewTemplate(template) {
  if (template === null || typeof template !== 'object') return createReviewTemplateForm()
  return {
    name: template.name ?? '',
    applies_to: template.applies_to ?? '',
    has_observations: template.has_observations === true,
    scale_labels: Array.isArray(template.scale_labels) ? [...template.scale_labels] : [...DEFAULT_SCALE_LABELS],
    sections: sortBySortOrder(template.sections).map(buildSectionForm),
  }
}

export function addTemplateSection(templateForm) {
  if (templateForm.sections.length >= SECTIONS_MAX) return templateForm
  return { ...templateForm, sections: [...templateForm.sections, createBlankSection()] }
}

export function removeTemplateSection(templateForm, sectionIndex) {
  if (templateForm.sections.length <= SECTIONS_MIN) return templateForm
  return { ...templateForm, sections: templateForm.sections.filter((_section, index) => index !== sectionIndex) }
}

export function addSectionCriterion(section) {
  if (section.criteria.length >= CRITERIA_MAX) return section
  return { ...section, criteria: [...section.criteria, createBlankCriterion()] }
}

export function removeSectionCriterion(section, criterionIndex) {
  if (section.criteria.length <= CRITERIA_MIN) return section
  return { ...section, criteria: section.criteria.filter((_criterion, index) => index !== criterionIndex) }
}

export function listFormWeights(templateForm) {
  return templateForm.sections.flatMap((section) => section.criteria.map((criterion) => criterion.weight))
}

function isValidWeight(weightText) {
  const weightHundredths = toCents(toText(weightText))
  return weightHundredths !== null && weightHundredths >= MIN_WEIGHT_HUNDREDTHS && weightHundredths <= WEIGHT_TOTAL_HUNDREDTHS
}

function findCriterionErrors(criterion, criterionKey) {
  const criterionErrors = {}
  const descriptionText = toText(criterion.description)
  if (descriptionText === '') criterionErrors[`${criterionKey}.description`] = [REQUIRED_MESSAGE]
  if (descriptionText.length > CRITERION_MAX_LENGTH) {
    criterionErrors[`${criterionKey}.description`] = [buildLengthMessage(CRITERION_MAX_LENGTH)]
  }
  if (!isValidWeight(criterion.weight)) criterionErrors[`${criterionKey}.weight`] = [WEIGHT_MESSAGE]
  return criterionErrors
}

function findSectionErrors(section, sectionIndex) {
  const sectionKey = `sections.${sectionIndex}`
  const sectionErrors = {}
  const titleText = toText(section.title)
  if (titleText === '') sectionErrors[`${sectionKey}.title`] = [REQUIRED_MESSAGE]
  if (titleText.length > SECTION_TITLE_MAX_LENGTH) sectionErrors[`${sectionKey}.title`] = [buildLengthMessage(SECTION_TITLE_MAX_LENGTH)]
  const criterionCount = section.criteria.length
  if (criterionCount < CRITERIA_MIN || criterionCount > CRITERIA_MAX) {
    sectionErrors[`${sectionKey}.criteria`] = [`Add between ${CRITERIA_MIN} and ${CRITERIA_MAX} criteria.`]
  }
  const criterionErrorList = section.criteria.map((criterion, index) => findCriterionErrors(criterion, `${sectionKey}.criteria.${index}`))
  return Object.assign(sectionErrors, ...criterionErrorList)
}

function findScaleLabelErrors(scaleLabels) {
  const labelErrors = {}
  const labelTexts = scaleLabels.map(toText)
  labelTexts.forEach((labelText, labelIndex) => {
    if (labelText === '') labelErrors[`scale_labels.${labelIndex}`] = [REQUIRED_MESSAGE]
    if (labelText.length > SCALE_LABEL_MAX_LENGTH) labelErrors[`scale_labels.${labelIndex}`] = [buildLengthMessage(SCALE_LABEL_MAX_LENGTH)]
  })
  const filledLabels = labelTexts.filter((labelText) => labelText !== '').map((labelText) => labelText.toLowerCase())
  if (new Set(filledLabels).size !== filledLabels.length) labelErrors.scale_labels = [DUPLICATE_LABEL_MESSAGE]
  return labelErrors
}

function findNameErrors(templateForm) {
  const nameErrors = {}
  const nameText = toText(templateForm.name)
  if (nameText === '') nameErrors.name = [REQUIRED_MESSAGE]
  if (nameText.length > TEMPLATE_NAME_MAX_LENGTH) nameErrors.name = [buildLengthMessage(TEMPLATE_NAME_MAX_LENGTH)]
  if (toText(templateForm.applies_to).length > APPLIES_TO_MAX_LENGTH) nameErrors.applies_to = [buildLengthMessage(APPLIES_TO_MAX_LENGTH)]
  return nameErrors
}

function findSumErrors(templateForm) {
  const weightTotal = computeWeightTotal(listFormWeights(templateForm).map(toText))
  if (weightTotal === null || weightTotal === WEIGHT_TOTAL_HUNDREDTHS) return {}
  return { sections: [SUM_MESSAGE] }
}

export function findReviewTemplateErrors(templateForm) {
  const templateErrors = { ...findNameErrors(templateForm), ...findScaleLabelErrors(templateForm.scale_labels) }
  const sectionCount = templateForm.sections.length
  if (sectionCount < SECTIONS_MIN || sectionCount > SECTIONS_MAX) templateErrors.sections = [SECTIONS_COUNT_MESSAGE]
  const sectionErrorList = templateForm.sections.map(findSectionErrors)
  return Object.assign(templateErrors, ...sectionErrorList, findSumErrors(templateForm))
}

export function findCopyErrors(copyForm) {
  const nameText = toText(copyForm.name)
  if (nameText === '') return { name: [REQUIRED_MESSAGE] }
  if (nameText.length > COPY_NAME_MAX_LENGTH) return { name: [buildLengthMessage(COPY_NAME_MAX_LENGTH)] }
  return {}
}

function buildSectionPayload(section) {
  return {
    title: toText(section.title),
    criteria: section.criteria.map((criterion) => ({
      description: toText(criterion.description),
      weight: formatCentsAsAmount(toCents(toText(criterion.weight))),
    })),
  }
}

export function buildReviewTemplatePayload(templateForm) {
  const appliesToText = toText(templateForm.applies_to)
  return {
    name: toText(templateForm.name),
    applies_to: appliesToText === '' ? null : appliesToText,
    scale_labels: templateForm.scale_labels.map(toText),
    has_observations: templateForm.has_observations === true,
    sections: templateForm.sections.map(buildSectionPayload),
  }
}
