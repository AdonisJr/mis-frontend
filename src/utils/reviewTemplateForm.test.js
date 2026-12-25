import { describe, it, expect } from 'vitest'
import {
  CRITERIA_MAX,
  SECTIONS_MAX,
  addSectionCriterion,
  addTemplateSection,
  buildFormFromReviewTemplate,
  buildReviewTemplatePayload,
  createReviewTemplateForm,
  findCopyErrors,
  findReviewTemplateErrors,
  listFormWeights,
  removeSectionCriterion,
  removeTemplateSection,
} from '@/utils/reviewTemplateForm.js'

function buildValidForm() {
  const templateForm = createReviewTemplateForm()
  templateForm.name = 'Teaching staff'
  templateForm.sections = [
    {
      title: 'Teaching',
      criteria: [
        { description: 'Plans lessons', weight: '60.00' },
        { description: 'Manages class', weight: '40.00' },
      ],
    },
  ]
  return templateForm
}

function setWeights(templateForm, firstWeight, secondWeight) {
  const nextForm = buildValidForm()
  nextForm.sections[0].criteria[0].weight = firstWeight
  nextForm.sections[0].criteria[1].weight = secondWeight
  return { ...templateForm, sections: nextForm.sections }
}

describe('reviewTemplateForm', () => {
  it('starts with the default scale and one blank section', () => {
    const templateForm = createReviewTemplateForm()
    expect(templateForm.scale_labels).toHaveLength(5)
    expect(templateForm.sections).toHaveLength(1)
    expect(templateForm.sections[0].criteria).toHaveLength(1)
    expect(templateForm.has_observations).toBe(false)
  })

  it('round-trips a saved template in sort order', () => {
    const template = {
      name: 'T',
      applies_to: null,
      has_observations: true,
      scale_labels: ['a', 'b', 'c', 'd', 'e'],
      sections: [
        { title: 'Second', sort_order: 2, criteria: [{ description: 'x', weight: '100.00', sort_order: 1 }] },
        {
          title: 'First',
          sort_order: 1,
          criteria: [
            { description: 'b', weight: '10.00', sort_order: 2 },
            { description: 'a', weight: '5.00', sort_order: 1 },
          ],
        },
      ],
    }
    const templateForm = buildFormFromReviewTemplate(template)
    expect(templateForm.sections.map((section) => section.title)).toEqual(['First', 'Second'])
    expect(templateForm.sections[0].criteria.map((criterion) => criterion.description)).toEqual(['a', 'b'])
    expect(templateForm.applies_to).toBe('')
    expect(buildFormFromReviewTemplate(null).sections).toHaveLength(1)
  })

  it('keeps at least one section and at most ten', () => {
    let templateForm = createReviewTemplateForm()
    expect(removeTemplateSection(templateForm, 0).sections).toHaveLength(1)
    for (let index = 0; index < SECTIONS_MAX + 2; index += 1) templateForm = addTemplateSection(templateForm)
    expect(templateForm.sections).toHaveLength(SECTIONS_MAX)
    expect(removeTemplateSection(templateForm, 0).sections).toHaveLength(SECTIONS_MAX - 1)
  })

  it('keeps at least one criterion and at most thirty', () => {
    let section = createReviewTemplateForm().sections[0]
    expect(removeSectionCriterion(section, 0).criteria).toHaveLength(1)
    for (let index = 0; index < CRITERIA_MAX + 2; index += 1) section = addSectionCriterion(section)
    expect(section.criteria).toHaveLength(CRITERIA_MAX)
    expect(removeSectionCriterion(section, 0).criteria).toHaveLength(CRITERIA_MAX - 1)
  })

  it('refuses a blank name and blank or duplicate scale labels', () => {
    const templateForm = { ...buildValidForm(), name: ' ', scale_labels: ['Poor', 'poor', '', 'D', 'E'] }
    const templateErrors = findReviewTemplateErrors(templateForm)
    expect(templateErrors.name).toBeDefined()
    expect(templateErrors['scale_labels.2']).toBeDefined()
    expect(templateErrors.scale_labels).toBeDefined()
    expect(findReviewTemplateErrors(buildValidForm())).toEqual({})
  })

  it('refuses weights of 0, 100.01, 1.234 and abc but accepts 33.33', () => {
    for (const badWeight of ['0', '100.01', '1.234', 'abc', '']) {
      const templateErrors = findReviewTemplateErrors(setWeights(buildValidForm(), badWeight, '40.00'))
      expect(templateErrors['sections.0.criteria.0.weight']).toBeDefined()
    }
    const goodErrors = findReviewTemplateErrors(setWeights(buildValidForm(), '33.33', '66.67'))
    expect(goodErrors['sections.0.criteria.0.weight']).toBeUndefined()
    expect(goodErrors.sections).toBeUndefined()
  })

  it('puts a sum other than 100 on sections', () => {
    expect(findReviewTemplateErrors(setWeights(buildValidForm(), '60.00', '39.99')).sections).toEqual([
      'The criteria weights must total 100.',
    ])
    expect(findReviewTemplateErrors(setWeights(buildValidForm(), '60.00', '40.00')).sections).toBeUndefined()
    expect(listFormWeights(buildValidForm())).toEqual(['60.00', '40.00'])
    expect(findCopyErrors({ name: '' }).name).toBeDefined()
    expect(findCopyErrors({ name: 'x'.repeat(101) }).name).toBeDefined()
    expect(findCopyErrors({ name: 'Copy' })).toEqual({})
  })

  it('builds the exact payload and pads weights to two decimals', () => {
    const templateForm = setWeights({ ...buildValidForm(), applies_to: ' ' }, '25.5', '74.5')
    const templatePayload = buildReviewTemplatePayload(templateForm)
    expect(Object.keys(templatePayload)).toEqual(['name', 'applies_to', 'scale_labels', 'has_observations', 'sections'])
    expect(templatePayload.applies_to).toBeNull()
    expect(templatePayload.sections[0].criteria[0]).toEqual({ description: 'Plans lessons', weight: '25.50' })
  })
})
