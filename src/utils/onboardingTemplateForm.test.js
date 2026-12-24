import { describe, it, expect } from 'vitest'
import {
  TEMPLATE_ITEMS_MAX,
  addTemplateItem,
  buildFormFromTemplate,
  buildOnboardingTemplatePayload,
  createOnboardingTemplateForm,
  findOnboardingTemplateErrors,
  removeTemplateItem,
} from '@/utils/onboardingTemplateForm.js'

function buildValidForm() {
  return {
    name: 'Teacher',
    items: [
      { label: 'Resume', kind: 'document', hr_document_type_id: '4' },
      { label: 'Orientation', kind: 'orientation', hr_document_type_id: '' },
    ],
  }
}

describe('onboardingTemplateForm', () => {
  it('starts with one blank document item', () => {
    expect(createOnboardingTemplateForm()).toEqual({
      name: '',
      items: [{ label: '', kind: 'document', hr_document_type_id: '' }],
    })
  })

  it('fills the form in sort order with the type id as text', () => {
    const templateForm = buildFormFromTemplate({
      name: 'Teacher',
      items: [
        { label: 'B', kind: 'task', document_type: null, sort_order: 2 },
        { label: 'A', kind: 'document', document_type: { id: 4, name: 'Resume' }, sort_order: 1 },
      ],
    })
    expect(templateForm.items.map((item) => item.label)).toEqual(['A', 'B'])
    expect(templateForm.items[0].hr_document_type_id).toBe('4')
  })

  it('adds an item up to 50 and never removes the last one', () => {
    let templateForm = createOnboardingTemplateForm()
    for (let step = 0; step < 60; step += 1) templateForm = addTemplateItem(templateForm)
    expect(templateForm.items).toHaveLength(TEMPLATE_ITEMS_MAX)
    const singleItemForm = createOnboardingTemplateForm()
    expect(removeTemplateItem(singleItemForm, 0).items).toHaveLength(1)
    expect(removeTemplateItem(buildValidForm(), 0).items.map((item) => item.label)).toEqual(['Orientation'])
  })

  it('reports a document item without a type on its own row key', () => {
    const templateForm = buildValidForm()
    templateForm.items[0].hr_document_type_id = ''
    expect(findOnboardingTemplateErrors(templateForm)).toEqual({ 'items.0.hr_document_type_id': ['Choose a value.'] })
    expect(findOnboardingTemplateErrors(buildValidForm())).toEqual({})
  })

  it('requires a name and a label and limits their length', () => {
    const blankErrors = findOnboardingTemplateErrors(createOnboardingTemplateForm())
    expect(blankErrors.name).toEqual(['This field is required.'])
    expect(blankErrors['items.0.label']).toEqual(['This field is required.'])
    const longForm = buildValidForm()
    longForm.name = 'a'.repeat(101)
    longForm.items[1].label = 'a'.repeat(151)
    expect(Object.keys(findOnboardingTemplateErrors(longForm)).sort()).toEqual(['items.1.label', 'name'])
  })

  it('refuses 51 items and an unknown kind', () => {
    const manyForm = { name: 'T', items: Array.from({ length: 51 }, () => ({ label: 'x', kind: 'task', hr_document_type_id: '' })) }
    expect(findOnboardingTemplateErrors(manyForm).items).toEqual(['Add between 1 and 50 items.'])
    const kindForm = { name: 'T', items: [{ label: 'x', kind: 'mystery', hr_document_type_id: '' }] }
    expect(findOnboardingTemplateErrors(kindForm)['items.0.kind']).toEqual(['Choose a value.'])
  })

  it('builds a payload of name and items only, with null types for non-document kinds', () => {
    const templatePayload = buildOnboardingTemplatePayload({ ...buildValidForm(), name: ' Teacher ' })
    expect(Object.keys(templatePayload)).toEqual(['name', 'items'])
    expect(templatePayload.items).toEqual([
      { label: 'Resume', kind: 'document', hr_document_type_id: 4 },
      { label: 'Orientation', kind: 'orientation', hr_document_type_id: null },
    ])
    expect(templatePayload.name).toBe('Teacher')
  })
})
