import { describe, it, expect } from 'vitest'
import {
  PARENT_SLIP_INSTRUCTIONS,
  buildParentAccountConfirm,
  buildParentSlipFieldLines,
  buildParentSlipRow,
  buildUnlinkConfirmMessage,
  formatLinkedChildren,
  formatMobileNumber,
} from '@/utils/parentDisplay.js'

const PARENT = { id: 5, name: 'Maria Dela Cruz', mobile_number: '09171234567' }
const WHO = 'Maria Dela Cruz (0917 123 4567)'

describe('formatMobileNumber', () => {
  it('groups a valid number 4-3-4 and keeps other text', () => {
    expect(formatMobileNumber('09171234567')).toBe('0917 123 4567')
    expect(formatMobileNumber('12345')).toBe('12345')
    expect(formatMobileNumber(null)).toBe('—')
    expect(formatMobileNumber('')).toBe('—')
  })
})

describe('buildParentAccountConfirm', () => {
  it('describes a password reset', () => {
    expect(buildParentAccountConfirm('reset', PARENT)).toEqual({
      title: 'Reset parent password',
      message: `Give ${WHO} a new temporary password? The old password stops working and the parent is signed out of the app.`,
      confirmLabel: 'Reset password',
      isDestructive: false,
    })
  })

  it('marks deactivate as destructive', () => {
    expect(buildParentAccountConfirm('deactivate', PARENT)).toEqual({
      title: 'Deactivate parent account',
      message: `Deactivate the parent account of ${WHO}? The parent is signed out and cannot log in until it is reactivated.`,
      confirmLabel: 'Deactivate',
      isDestructive: true,
    })
  })

  it('describes a reactivation', () => {
    expect(buildParentAccountConfirm('reactivate', PARENT)).toEqual({
      title: 'Reactivate parent account',
      message: `Reactivate the parent account of ${WHO}? The parent can log in again with the current password.`,
      confirmLabel: 'Reactivate',
      isDestructive: false,
    })
  })

  it('returns null for create, unknown actions and a missing parent', () => {
    expect(buildParentAccountConfirm('create', PARENT)).toBeNull()
    expect(buildParentAccountConfirm('nope', PARENT)).toBeNull()
    expect(buildParentAccountConfirm(undefined, undefined)).toBeNull()
  })
})

describe('buildUnlinkConfirmMessage', () => {
  it('names the parent, relationship and student', () => {
    const linkedParent = { ...PARENT, relationship: 'Mother' }
    expect(buildUnlinkConfirmMessage(linkedParent, 'Dela Cruz, Andrea M.')).toBe(
      'Unlink Maria Dela Cruz (Mother) from Dela Cruz, Andrea M.? The parent no longer sees this student in the app. The parent account stays.',
    )
  })
})

describe('buildParentSlipRow', () => {
  it('maps a parent and password to a slip row', () => {
    expect(buildParentSlipRow(PARENT, 'Kx7mQ4pa')).toEqual({
      key: 'parent-5',
      name: 'Maria Dela Cruz',
      username: '09171234567',
      temporaryPassword: 'Kx7mQ4pa',
    })
    expect(buildParentSlipRow(PARENT, '  ')).toBeNull()
    expect(buildParentSlipRow(PARENT, undefined)).toBeNull()
  })
})

describe('buildParentSlipFieldLines', () => {
  it('lists parent, username and temporary password in order', () => {
    const slipRow = buildParentSlipRow(PARENT, 'Kx7mQ4pa')
    expect(buildParentSlipFieldLines(slipRow)).toEqual([
      { label: 'Parent', value: 'Maria Dela Cruz' },
      { label: 'Username (mobile number)', value: '09171234567' },
      { label: 'Temporary password', value: 'Kx7mQ4pa' },
    ])
  })
})

describe('PARENT_SLIP_INSTRUCTIONS', () => {
  it('is frozen with three texts', () => {
    expect(Object.isFrozen(PARENT_SLIP_INSTRUCTIONS)).toBe(true)
    expect(PARENT_SLIP_INSTRUCTIONS).toHaveLength(3)
  })
})

describe('formatLinkedChildren', () => {
  it('joins the children with their relationship', () => {
    const children = [
      { last_name: 'Dela Cruz', first_name: 'Andrea', middle_name: 'Mendoza', relationship: 'Mother' },
      { last_name: 'Dela Cruz', first_name: 'Paolo', middle_name: null, relationship: 'Mother' },
    ]
    expect(formatLinkedChildren(children)).toBe('Dela Cruz, Andrea M. (Mother); Dela Cruz, Paolo (Mother)')
    expect(formatLinkedChildren([])).toBe('—')
    expect(formatLinkedChildren(undefined)).toBe('—')
  })
})
