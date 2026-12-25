import { describe, it, expect } from 'vitest'
import {
  buildStageMovePayload,
  createStageMoveForm,
  findStageMoveErrors,
} from '@/utils/applicationStageForm.js'

describe('applicationStageForm', () => {
  it('starts with no stage and no note', () => {
    expect(createStageMoveForm()).toEqual({ stage: '', note: '' })
  })

  it('requires a stage that is one of the offered targets', () => {
    expect(findStageMoveErrors({ stage: '', note: '' }, ['screening']).stage).toEqual(['Choose the next stage.'])
    expect(findStageMoveErrors({ stage: 'offer', note: '' }, ['screening']).stage).toEqual(['Choose the next stage.'])
    expect(findStageMoveErrors({ stage: 'screening', note: '' }, ['screening'])).toEqual({})
  })

  it('refuses a note above 500 characters', () => {
    const longNote = 'a'.repeat(501)
    expect(Object.keys(findStageMoveErrors({ stage: 'screening', note: longNote }, ['screening']))).toEqual(['note'])
    expect(findStageMoveErrors({ stage: 'screening', note: 'a'.repeat(500) }, ['screening'])).toEqual({})
  })

  it('sends a blank note as null', () => {
    expect(buildStageMovePayload({ stage: 'rejected', note: '  ' })).toEqual({ stage: 'rejected', note: null })
    expect(buildStageMovePayload({ stage: 'rejected', note: ' no show ' })).toEqual({ stage: 'rejected', note: 'no show' })
  })
})
