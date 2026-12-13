import http from '@/services/http.js'

const RFID_OPEN_PATH = '/rfid/open'
const RFID_CLOSE_PATH = '/rfid/close'
const INVALID_RFID_MESSAGE = 'A scanned card UID is required.'

export function assertCardUid(rfid) {
  if (typeof rfid === 'string' && rfid.trim() !== '') return
  throw new Error(INVALID_RFID_MESSAGE)
}

export async function openRfidChannel() {
  const response = await http.post(RFID_OPEN_PATH)
  return response.data
}

export async function closeRfidChannel() {
  // runs during cleanup (unmount, logout, route leave), where a 401/403 toast would be noise
  const response = await http.post(RFID_CLOSE_PATH, null, { skipAuthHandling: true })
  return response.data
}
