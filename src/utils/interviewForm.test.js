import { describe, it, expect } from 'vitest'
import {
  INTERVIEW_FIELD_KEYS,
  buildFormFromInterview,
  buildInterviewPayload,
  createInterviewForm,
  findInterviewErrors,
} from '@/utils/interviewForm.js'

function buildValidForm(patch = {}) {
  return { ...createInterviewForm('2026-12-28'), interview_time: '09:30', interviewers: 'HR', ...patch }
}

describe('interviewForm', () => {
  it('refuses 24:00 and 9:00 as a time and accepts 09:00', () => {
    expect(findInterviewErrors(buildValidForm({ interview_time: '24:00' })).interview_time).toEqual(['Enter a time as HH:MM.'])
    expect(findInterviewErrors(buildValidForm({ interview_time: '9:00' })).interview_time).toEqual(['Enter a time as HH:MM.'])
    expect(findInterviewErrors(buildValidForm({ interview_time: '09:00' }))).toEqual({})
  })

  it('reports a bad date or time under scheduled_at too, so the be key lands', () => {
    const interviewErrors = findInterviewErrors(buildValidForm({ interview_date: '2026-02-30' }))
    expect(interviewErrors.interview_date).toEqual(['Enter a valid date.'])
    expect(interviewErrors.scheduled_at).toEqual(['Enter a valid date.'])
  })

  it('splits scheduled_at into a date and a time and joins them back', () => {
    const interviewForm = buildFormFromInterview({
      scheduled_at: '2026-12-28 09:30',
      interviewers: 'HR',
      notes: null,
      rating: 4,
      recommendation: null,
    })
    expect(interviewForm).toEqual({
      interview_date: '2026-12-28',
      interview_time: '09:30',
      interviewers: 'HR',
      notes: '',
      rating: '4',
      recommendation: '',
    })
    expect(buildInterviewPayload(interviewForm).scheduled_at).toBe('2026-12-28 09:30')
  })

  it('refuses ratings 0 and 6 and sends 5 as the number 5', () => {
    expect(findInterviewErrors(buildValidForm({ rating: '0' })).rating).toEqual(['Choose a rating from 1 to 5.'])
    expect(findInterviewErrors(buildValidForm({ rating: '6' })).rating).toEqual(['Choose a rating from 1 to 5.'])
    expect(findInterviewErrors(buildValidForm({ rating: '5' }))).toEqual({})
    expect(buildInterviewPayload(buildValidForm({ rating: '5' })).rating).toBe(5)
    expect(buildInterviewPayload(buildValidForm({ rating: '' })).rating).toBeNull()
  })

  it('requires interviewers and limits the texts', () => {
    expect(findInterviewErrors(buildValidForm({ interviewers: ' ' })).interviewers).toEqual(['This field is required.'])
    const longErrors = findInterviewErrors(
      buildValidForm({ interviewers: 'a'.repeat(501), notes: 'a'.repeat(5001), recommendation: 'a'.repeat(1001) }),
    )
    expect(Object.keys(longErrors).sort()).toEqual(['interviewers', 'notes', 'recommendation'])
    expect(findInterviewErrors(buildValidForm({ notes: 'a'.repeat(5000) }))).toEqual({})
  })

  it('builds a payload with exactly the five keys', () => {
    const interviewPayload = buildInterviewPayload(buildValidForm({ notes: ' ', recommendation: 'Hire' }))
    expect(Object.keys(interviewPayload).sort()).toEqual([...INTERVIEW_FIELD_KEYS].sort())
    expect(interviewPayload).toEqual({
      scheduled_at: '2026-12-28 09:30',
      interviewers: 'HR',
      notes: null,
      rating: null,
      recommendation: 'Hire',
    })
  })
})
