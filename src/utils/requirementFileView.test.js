import { describe, it, expect } from 'vitest'
import {
  FILE_OPEN_DOWNLOAD,
  FILE_OPEN_NAVIGATE,
  FILE_URL_REVOKE_DELAY_MS,
  planFileOpen,
} from '@/utils/requirementFileView.js'

describe('planFileOpen', () => {
  it('navigates the viewer tab when it opened', () => {
    expect(planFileOpen({ viewerOpened: true })).toBe(FILE_OPEN_NAVIGATE)
  })

  it('falls back to a download when the popup was blocked', () => {
    expect(planFileOpen({ viewerOpened: false })).toBe(FILE_OPEN_DOWNLOAD)
    expect(planFileOpen(undefined)).toBe(FILE_OPEN_DOWNLOAD)
  })

  it('keeps object URLs alive for 60 seconds', () => {
    expect(FILE_URL_REVOKE_DELAY_MS).toBe(60000)
  })
})
