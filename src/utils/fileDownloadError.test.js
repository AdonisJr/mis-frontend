import { describe, it, expect } from 'vitest'
import { readDownloadErrorOutcome } from '@/utils/fileDownloadError.js'

const FALLBACK_MESSAGE = 'Could not download.'

function buildBlobError(status, body) {
  return { response: { status, data: new Blob([body]) } }
}

describe('readDownloadErrorOutcome', () => {
  it('returns null for 401 and 403, which http.js already toasted', async () => {
    await expect(readDownloadErrorOutcome({ response: { status: 401 } }, FALLBACK_MESSAGE)).resolves.toBeNull()
    await expect(readDownloadErrorOutcome({ response: { status: 403 } }, FALLBACK_MESSAGE)).resolves.toBeNull()
  })

  it('routes a state 422 from a Blob body to its message and a reload', async () => {
    const stateBody = JSON.stringify({ message: 'No payslip of this payroll run is generated yet.', errors: { run: ['No payslip of this payroll run is generated yet.'] } })
    await expect(readDownloadErrorOutcome(buildBlobError(422, stateBody), FALLBACK_MESSAGE)).resolves.toEqual({
      message: 'No payslip of this payroll run is generated yet.',
      shouldReload: true,
    })
  })

  it('reads the message of a 404 Blob body and reloads', async () => {
    const missingBody = JSON.stringify({ message: 'No file is attached to this record.' })
    await expect(readDownloadErrorOutcome(buildBlobError(404, missingBody), FALLBACK_MESSAGE)).resolves.toEqual({
      message: 'No file is attached to this record.',
      shouldReload: true,
    })
  })

  it('falls back when the Blob is not JSON or the error has no response', async () => {
    await expect(readDownloadErrorOutcome(buildBlobError(500, 'oops'), FALLBACK_MESSAGE)).resolves.toEqual({
      message: FALLBACK_MESSAGE,
      shouldReload: false,
    })
    await expect(readDownloadErrorOutcome(new Error('Network Error'), FALLBACK_MESSAGE)).resolves.toEqual({
      message: FALLBACK_MESSAGE,
      shouldReload: false,
    })
  })
})
