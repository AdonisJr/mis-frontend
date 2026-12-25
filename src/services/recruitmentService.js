import http from '@/services/http.js'

const JOB_OPENINGS_PATH = '/hr/job-openings'
const APPLICANTS_PATH = '/hr/applicants'
const APPLICATIONS_PATH = '/hr/applications'
const INTERVIEWS_PATH = '/hr/interviews'
const STATUS_SEGMENT = '/status'
const APPLICATIONS_SEGMENT = '/applications'
const RESUME_SEGMENT = '/resume'
const STAGE_SEGMENT = '/stage'
const INTERVIEWS_SEGMENT = '/interviews'
const HIRE_SEGMENT = '/hire'
const RESUME_FIELD = 'resume'
const APPLICANT_TEXT_FIELDS = ['last_name', 'first_name', 'middle_name', 'birth_date', 'contact', 'email', 'address', 'source']
const BLOB_RESPONSE_TYPE = 'blob'
const INVALID_RECORD_ID_MESSAGE = 'A valid record id is required.'
const FIRST_PAGE = 1
const SECOND_PAGE = 2

function buildRecordPath(basePath, recordId) {
  if (!Number.isInteger(recordId) || recordId <= 0) throw new Error(INVALID_RECORD_ID_MESSAGE)
  return `${basePath}/${recordId}`
}

function buildApplicantFormData(applicantPayload) {
  const formData = new FormData()
  APPLICANT_TEXT_FIELDS.forEach((fieldKey) => formData.append(fieldKey, applicantPayload[fieldKey] ?? ''))
  if (applicantPayload[RESUME_FIELD] instanceof Blob) formData.append(RESUME_FIELD, applicantPayload[RESUME_FIELD])
  return formData
}

export async function fetchJobOpenings(listParams) {
  const response = await http.get(JOB_OPENINGS_PATH, { params: listParams })
  return response.data
}

export async function fetchAllJobOpenings(listParams) {
  const firstPageResponse = await fetchJobOpenings({ ...listParams, page: FIRST_PAGE })
  const lastPage = firstPageResponse?.meta?.last_page
  const laterPageNumbers = Number.isInteger(lastPage)
    ? Array.from({ length: Math.max(lastPage - FIRST_PAGE, 0) }, (_unused, index) => index + SECOND_PAGE)
    : []
  const laterPageResponses = await Promise.all(
    laterPageNumbers.map((pageNumber) => fetchJobOpenings({ ...listParams, page: pageNumber })),
  )
  const pageResponses = [firstPageResponse, ...laterPageResponses]
  return { job_openings: pageResponses.flatMap((openingPage) => openingPage?.job_openings ?? []) }
}

export async function fetchJobOpening(openingId) {
  const response = await http.get(buildRecordPath(JOB_OPENINGS_PATH, openingId))
  return response.data
}

export async function createJobOpening(openingPayload) {
  const response = await http.post(JOB_OPENINGS_PATH, openingPayload)
  return response.data
}

export async function updateJobOpening(openingId, openingPayload) {
  const response = await http.put(buildRecordPath(JOB_OPENINGS_PATH, openingId), openingPayload)
  return response.data
}

export async function deleteJobOpening(openingId) {
  const response = await http.delete(buildRecordPath(JOB_OPENINGS_PATH, openingId))
  return response.data
}

export async function changeJobOpeningStatus(openingId, status) {
  const response = await http.put(buildRecordPath(JOB_OPENINGS_PATH, openingId) + STATUS_SEGMENT, { status })
  return response.data
}

export async function fetchOpeningApplications(openingId) {
  const response = await http.get(buildRecordPath(JOB_OPENINGS_PATH, openingId) + APPLICATIONS_SEGMENT)
  return response.data
}

export async function fetchApplicants(listParams) {
  const response = await http.get(APPLICANTS_PATH, { params: listParams })
  return response.data
}

export async function fetchApplicant(applicantId) {
  const response = await http.get(buildRecordPath(APPLICANTS_PATH, applicantId))
  return response.data
}

export async function createApplicant(applicantPayload) {
  const response = await http.post(APPLICANTS_PATH, buildApplicantFormData(applicantPayload))
  return response.data
}

export async function updateApplicant(applicantId, applicantPayload) {
  const applicantPath = buildRecordPath(APPLICANTS_PATH, applicantId)
  const response = await http.post(applicantPath, buildApplicantFormData(applicantPayload))
  return response.data
}

export async function deleteApplicant(applicantId) {
  const response = await http.delete(buildRecordPath(APPLICANTS_PATH, applicantId))
  return response.data
}

export async function fetchApplicantResume(applicantId) {
  const response = await http.get(buildRecordPath(APPLICANTS_PATH, applicantId) + RESUME_SEGMENT, {
    responseType: BLOB_RESPONSE_TYPE,
  })
  return response.data
}

export async function fetchApplicantApplications(applicantId) {
  const response = await http.get(buildRecordPath(APPLICANTS_PATH, applicantId) + APPLICATIONS_SEGMENT)
  return response.data
}

export async function createApplication(applicantId, openingId) {
  const response = await http.post(buildRecordPath(APPLICANTS_PATH, applicantId) + APPLICATIONS_SEGMENT, {
    job_opening_id: openingId,
  })
  return response.data
}

export async function moveApplicationStage(applicationId, stagePayload) {
  const response = await http.put(buildRecordPath(APPLICATIONS_PATH, applicationId) + STAGE_SEGMENT, stagePayload)
  return response.data
}

export async function hireApplication(applicationId, hirePayload) {
  const response = await http.post(buildRecordPath(APPLICATIONS_PATH, applicationId) + HIRE_SEGMENT, hirePayload)
  return response.data
}

export async function fetchApplicationInterviews(applicationId) {
  const response = await http.get(buildRecordPath(APPLICATIONS_PATH, applicationId) + INTERVIEWS_SEGMENT)
  return response.data
}

export async function createInterview(applicationId, interviewPayload) {
  const interviewsPath = buildRecordPath(APPLICATIONS_PATH, applicationId) + INTERVIEWS_SEGMENT
  const response = await http.post(interviewsPath, interviewPayload)
  return response.data
}

export async function updateInterview(interviewId, interviewPayload) {
  const response = await http.put(buildRecordPath(INTERVIEWS_PATH, interviewId), interviewPayload)
  return response.data
}

export async function deleteInterview(interviewId) {
  const response = await http.delete(buildRecordPath(INTERVIEWS_PATH, interviewId))
  return response.data
}
