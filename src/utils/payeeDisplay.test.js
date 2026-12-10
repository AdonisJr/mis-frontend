import { describe, it, expect } from 'vitest'
import {
  buildPayeeDeactivateMessage,
  buildPayeeDeleteMessage,
  buildPayeeReactivateMessage,
  buildPayeeRows,
  listPayeeOptions,
} from '@/utils/payeeDisplay.js'

const FULL_PAYEE = {
  id: 1,
  name: 'Meralco',
  tin: '123',
  contact_no: '0917',
  email: 'a@b.co',
  default_expense_account: { id: 5, code: '5010', name: 'Utilities' },
  is_active: true,
  is_used: false,
}
const BARE_PAYEE = { id: 2, name: 'Aling Nena', tin: null, contact_no: null, email: null, default_expense_account: null, is_active: false, is_used: true }

describe('buildPayeeRows', () => {
  it('builds chips, texts and canDelete from is_used', () => {
    const [fullRow, bareRow] = buildPayeeRows([FULL_PAYEE, BARE_PAYEE])
    expect(fullRow).toMatchObject({
      key: 1,
      tinText: '123',
      accountText: '5010 Utilities',
      contactText: '0917 · a@b.co',
      statusChip: { label: 'Active' },
      canDelete: true,
    })
    expect(bareRow).toMatchObject({ tinText: '—', accountText: '—', contactText: '—', statusChip: { label: 'Inactive' }, canDelete: false })
    expect(buildPayeeRows(null)).toEqual([])
  })
})

describe('payee confirm texts', () => {
  it('names the payee in each prompt', () => {
    expect(buildPayeeDeactivateMessage(FULL_PAYEE)).toBe('Deactivate Meralco? It can no longer be picked on new vouchers.')
    expect(buildPayeeReactivateMessage(FULL_PAYEE)).toBe('Reactivate Meralco?')
    expect(buildPayeeDeleteMessage(FULL_PAYEE)).toBe('Delete Meralco? This cannot be undone.')
  })
})

describe('listPayeeOptions', () => {
  it('sorts by name and appends a missing inactive current payee with the suffix', () => {
    const options = listPayeeOptions([{ id: 3, name: 'Zeta', is_active: true }, FULL_PAYEE], { id: 9, name: 'Alpha', is_active: false })
    expect(options).toEqual([
      { value: '9', label: 'Alpha (inactive)' },
      { value: '1', label: 'Meralco' },
      { value: '3', label: 'Zeta' },
    ])
    expect(listPayeeOptions([FULL_PAYEE], FULL_PAYEE)).toHaveLength(1)
  })
})
