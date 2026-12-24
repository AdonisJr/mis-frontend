import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import {
  createEmployeeOnboardingChecklist,
  createOnboardingTemplate,
  deleteOnboardingTemplate,
  fetchEmployeeOnboardingChecklist,
  fetchOnboardingChecklists,
  fetchOnboardingTemplates,
  setDefaultOnboardingTemplate,
  updateOnboardingChecklistItem,
  updateOnboardingTemplate,
} from '@/services/onboardingService.js'

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

describe('onboardingService', () => {
  it('lists the templates', async () => {
    http.get.mockResolvedValue({ data: { onboarding_templates: [] } })
    await expect(fetchOnboardingTemplates()).resolves.toEqual({ onboarding_templates: [] })
    expect(http.get).toHaveBeenCalledWith('/hr/onboarding-templates')
  })

  it('creates a template', async () => {
    http.post.mockResolvedValue({ data: { onboarding_template: { id: 1 } } })
    const templatePayload = { name: 'Teacher', items: [] }
    await expect(createOnboardingTemplate(templatePayload)).resolves.toEqual({ onboarding_template: { id: 1 } })
    expect(http.post).toHaveBeenCalledWith('/hr/onboarding-templates', templatePayload)
  })

  it('updates a template', async () => {
    http.put.mockResolvedValue({ data: { onboarding_template: { id: 2 } } })
    const templatePayload = { name: 'Staff', items: [] }
    await updateOnboardingTemplate(2, templatePayload)
    expect(http.put).toHaveBeenCalledWith('/hr/onboarding-templates/2', templatePayload)
  })

  it('makes a template the default', async () => {
    http.put.mockResolvedValue({ data: { onboarding_template: { id: 2 } } })
    await setDefaultOnboardingTemplate(2)
    expect(http.put).toHaveBeenCalledWith('/hr/onboarding-templates/2/default')
  })

  it('deletes a template', async () => {
    http.delete.mockResolvedValue({ data: '' })
    await deleteOnboardingTemplate(3)
    expect(http.delete).toHaveBeenCalledWith('/hr/onboarding-templates/3')
  })

  it('lists the checklists with params', async () => {
    http.get.mockResolvedValue({ data: { onboarding_checklists: [], meta: {} } })
    const listParams = { status: 'pending', page: 2 }
    await expect(fetchOnboardingChecklists(listParams)).resolves.toEqual({ onboarding_checklists: [], meta: {} })
    expect(http.get).toHaveBeenCalledWith('/hr/onboarding-checklists', { params: listParams })
  })

  it('reads the checklist of an employee', async () => {
    http.get.mockResolvedValue({ data: { onboarding_checklist: null } })
    await expect(fetchEmployeeOnboardingChecklist(4)).resolves.toEqual({ onboarding_checklist: null })
    expect(http.get).toHaveBeenCalledWith('/hr/employees/4/onboarding-checklist')
  })

  it('creates the checklist of an employee from a template', async () => {
    http.post.mockResolvedValue({ data: { onboarding_checklist: { id: 1 } } })
    await createEmployeeOnboardingChecklist(4, 7)
    expect(http.post).toHaveBeenCalledWith('/hr/employees/4/onboarding-checklist', { onboarding_template_id: 7 })
  })

  it('toggles a checklist item', async () => {
    http.put.mockResolvedValue({ data: { onboarding_checklist: { id: 1 } } })
    await expect(updateOnboardingChecklistItem(9, true)).resolves.toEqual({ onboarding_checklist: { id: 1 } })
    expect(http.put).toHaveBeenCalledWith('/hr/onboarding-checklist-items/9', { is_done: true })
  })

  it('rejects bad ids and a non-boolean is_done before any request', async () => {
    await expect(updateOnboardingTemplate(0, {})).rejects.toThrow('A valid record id is required.')
    await expect(setDefaultOnboardingTemplate(-1)).rejects.toThrow('A valid record id is required.')
    await expect(fetchEmployeeOnboardingChecklist('5')).rejects.toThrow('A valid record id is required.')
    await expect(updateOnboardingChecklistItem(9, 'yes')).rejects.toThrow('is_done must be a boolean.')
    expect(http.put).not.toHaveBeenCalled()
    expect(http.get).not.toHaveBeenCalled()
  })
})
