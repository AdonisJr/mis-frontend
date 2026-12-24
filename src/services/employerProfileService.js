import http from '@/services/http.js'

const EMPLOYER_PROFILE_PATH = '/employer-profile'

export async function fetchEmployerProfile() {
  const response = await http.get(EMPLOYER_PROFILE_PATH)
  return response.data
}

export async function updateEmployerProfile(profilePayload) {
  const response = await http.put(EMPLOYER_PROFILE_PATH, profilePayload)
  return response.data
}
