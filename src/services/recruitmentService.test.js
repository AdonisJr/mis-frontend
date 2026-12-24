import { describe, it, expect, vi, beforeEach } from 'vitest'
import http from '@/services/http.js'
import * as recruitmentService from '@/services/recruitmentService.js'

const {
  changeJobOpeningStatus,
  createApplicant,
  createApplication,
  createInterview,
  createJobOpening,
  deleteApplicant,
  deleteInterview,
  deleteJobOpening,
  fetchAllJobOpenings,
  fetchApplicant,
  fetchApplicantApplications,
  fetchApplicantResume,
  fetchApplicants,
  fetchApplicationInterviews,
  fetchJobOpening,
  fetchJobOpenings,
  fetchOpeningApplications,
  hireApplication,
  moveApplicationStage,
  updateApplicant,
  updateInterview,
  updateJobOpening,
} = recruitmentService

vi.mock('@/services/http.js', () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
  http.get.mockResolvedValue({ data: { ok: true } })
  http.post.mockResolvedValue({ data: { ok: true } })
  http.put.mockResolvedValue({ data: { ok: true } })
  http.delete.mockResolvedValue({ data: '' })
})

describe('recruitmentService', () => {
  it('lists job openings with params', async () => {
    await expect(fetchJobOpenings({ status: 'open', page: 2 })).resolves.toEqual({ ok: true })
    expect(http.get).toHaveBeenCalledWith('/hr/job-openings', { params: { status: 'open', page: 2 } })
  })

  it('walks every page of the job openings', async () => {
    http.get
      .mockResolvedValueOnce({ data: { job_openings: [{ id: 1 }], meta: { last_page: 2 } } })
      .mockResolvedValueOnce({ data: { job_openings: [{ id: 2 }], meta: { last_page: 2 } } })
    await expect(fetchAllJobOpenings({ status: 'open' })).resolves.toEqual({ job_openings: [{ id: 1 }, { id: 2 }] })
    expect(http.get).toHaveBeenNthCalledWith(2, '/hr/job-openings', { params: { status: 'open', page: 2 } })
  })

  it('reads one job opening', async () => {
    await fetchJobOpening(3)
    expect(http.get).toHaveBeenCalledWith('/hr/job-openings/3')
  })

  it('creates a job opening', async () => {
    await createJobOpening({ slots: 2 })
    expect(http.post).toHaveBeenCalledWith('/hr/job-openings', { slots: 2 })
  })

  it('updates a job opening', async () => {
    await updateJobOpening(3, { slots: 3 })
    expect(http.put).toHaveBeenCalledWith('/hr/job-openings/3', { slots: 3 })
  })

  it('deletes a job opening', async () => {
    await deleteJobOpening(3)
    expect(http.delete).toHaveBeenCalledWith('/hr/job-openings/3')
  })

  it('changes the status of a job opening', async () => {
    await changeJobOpeningStatus(3, 'closed')
    expect(http.put).toHaveBeenCalledWith('/hr/job-openings/3/status', { status: 'closed' })
  })

  it('lists the applications of an opening', async () => {
    await fetchOpeningApplications(3)
    expect(http.get).toHaveBeenCalledWith('/hr/job-openings/3/applications')
  })

  it('lists applicants with params', async () => {
    await fetchApplicants({ search: 'ana', page: 1 })
    expect(http.get).toHaveBeenCalledWith('/hr/applicants', { params: { search: 'ana', page: 1 } })
  })

  it('reads one applicant', async () => {
    await fetchApplicant(5)
    expect(http.get).toHaveBeenCalledWith('/hr/applicants/5')
  })

  it('creates an applicant as multipart on the collection path', async () => {
    await createApplicant({ last_name: 'Cruz', first_name: 'Ana', resume: new Blob(['x']) })
    const [path, formData] = http.post.mock.calls[0]
    expect(path).toBe('/hr/applicants')
    expect(formData.get('last_name')).toBe('Cruz')
    expect(formData.get('resume')).toBeInstanceOf(Blob)
  })

  it('updates an applicant with a multipart POST on the record path', async () => {
    await updateApplicant(5, { last_name: 'Cruz', first_name: 'Ana', middle_name: null, resume: null })
    const [path, formData] = http.post.mock.calls[0]
    expect(path).toBe('/hr/applicants/5')
    expect(formData.get('last_name')).toBe('Cruz')
  })

  it('deletes an applicant', async () => {
    await deleteApplicant(5)
    expect(http.delete).toHaveBeenCalledWith('/hr/applicants/5')
  })

  it('downloads the resume as a blob', async () => {
    const resumeBlob = new Blob(['x'])
    http.get.mockResolvedValue({ data: resumeBlob })
    await expect(fetchApplicantResume(5)).resolves.toBe(resumeBlob)
    expect(http.get).toHaveBeenCalledWith('/hr/applicants/5/resume', { responseType: 'blob' })
  })

  it('lists the applications of an applicant', async () => {
    await fetchApplicantApplications(5)
    expect(http.get).toHaveBeenCalledWith('/hr/applicants/5/applications')
  })

  it('applies an applicant to an opening', async () => {
    await createApplication(5, 3)
    expect(http.post).toHaveBeenCalledWith('/hr/applicants/5/applications', { job_opening_id: 3 })
  })

  it('moves an application to another stage', async () => {
    await moveApplicationStage(8, { stage: 'interview', note: null })
    expect(http.put).toHaveBeenCalledWith('/hr/applications/8/stage', { stage: 'interview', note: null })
  })

  it('hires an application', async () => {
    const hirePayload = { hire_date: '2026-12-24', onboarding_template_id: null }
    await hireApplication(8, hirePayload)
    expect(http.post).toHaveBeenCalledWith('/hr/applications/8/hire', hirePayload)
  })

  it('lists the interviews of an application', async () => {
    await fetchApplicationInterviews(8)
    expect(http.get).toHaveBeenCalledWith('/hr/applications/8/interviews')
  })

  it('creates an interview', async () => {
    const interviewPayload = { scheduled_at: '2026-12-28 09:30', interviewers: 'HR' }
    await createInterview(8, interviewPayload)
    expect(http.post).toHaveBeenCalledWith('/hr/applications/8/interviews', interviewPayload)
  })

  it('updates an interview', async () => {
    await updateInterview(2, { interviewers: 'HR' })
    expect(http.put).toHaveBeenCalledWith('/hr/interviews/2', { interviewers: 'HR' })
  })

  it('deletes an interview', async () => {
    await deleteInterview(2)
    expect(http.delete).toHaveBeenCalledWith('/hr/interviews/2')
  })

  it('rejects an invalid id before any request', async () => {
    const idCalls = [
      (badId) => fetchJobOpening(badId),
      (badId) => updateJobOpening(badId, {}),
      (badId) => deleteJobOpening(badId),
      (badId) => changeJobOpeningStatus(badId, 'open'),
      (badId) => fetchOpeningApplications(badId),
      (badId) => fetchApplicant(badId),
      (badId) => updateApplicant(badId, {}),
      (badId) => deleteApplicant(badId),
      (badId) => fetchApplicantResume(badId),
      (badId) => fetchApplicantApplications(badId),
      (badId) => createApplication(badId, 1),
      (badId) => moveApplicationStage(badId, {}),
      (badId) => hireApplication(badId, {}),
      (badId) => fetchApplicationInterviews(badId),
      (badId) => createInterview(badId, {}),
      (badId) => updateInterview(badId, {}),
      (badId) => deleteInterview(badId),
    ]
    for (const callWithId of idCalls) {
      for (const badId of [0, -1, '5']) {
        await expect(callWithId(badId)).rejects.toThrow('A valid record id is required.')
      }
    }
    expect(http.get).not.toHaveBeenCalled()
    expect(http.post).not.toHaveBeenCalled()
    expect(http.put).not.toHaveBeenCalled()
    expect(http.delete).not.toHaveBeenCalled()
  })

  it('fills the 8 text keys with an empty string and leaves out an absent resume', async () => {
    await updateApplicant(5, { last_name: 'Cruz', first_name: 'Ana', middle_name: null, resume: null })
    const [, formData] = http.post.mock.calls[0]
    const textKeys = ['last_name', 'first_name', 'middle_name', 'birth_date', 'contact', 'email', 'address', 'source']
    textKeys.forEach((fieldKey) => expect(formData.has(fieldKey)).toBe(true))
    expect(formData.get('middle_name')).toBe('')
    expect(formData.has('resume')).toBe(false)
  })
})
