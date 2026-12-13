import { describe, it, expect } from 'vitest'
import {
  LEAVE_BALANCE_COLUMNS,
  buildCarryOverResultText,
  buildEmployeeBalanceRows,
  buildLeaveBalanceRows,
  buildLeaveEntryRows,
} from '@/utils/leaveBalanceDisplay.js'

function buildBalance(overrides) {
  return {
    id: 1,
    leave_type: { id: 2, code: 'SIL', name: 'Service incentive leave', is_paid: true, max_days_per_request: null },
    year: 2031,
    carried_in: '0.00',
    accrued: '5.00',
    adjusted: '0.00',
    used: 1.5,
    carried_out: '0.00',
    expired: '0.00',
    available: '3.50',
    pending: '0.50',
    ...overrides,
  }
}

const CRUZ = { id: 3, employee_no: 'E-3', last_name: 'Cruz', first_name: 'Ana' }
const REYES = { id: 4, employee_no: 'E-4', last_name: 'Reyes', first_name: 'Ben' }

describe('leaveBalanceDisplay', () => {
  it('lists the columns', () => {
    expect(LEAVE_BALANCE_COLUMNS.map((column) => column.key)).toEqual([
      'employee', 'type', 'carried_in', 'accrued', 'adjusted', 'used', 'carried_out', 'expired', 'available', 'pending',
    ])
  })

  it('flattens groups with the name on the first row only', () => {
    const balanceRows = buildLeaveBalanceRows({
      employees: [
        { employee: CRUZ, balances: [buildBalance(), buildBalance({ id: 2, available: '-2.00' })] },
        { employee: REYES, balances: [] },
      ],
    })
    expect(balanceRows).toHaveLength(3)
    expect(balanceRows[0]).toMatchObject({
      balanceId: 1,
      employee: 'Cruz, Ana',
      employeeId: 3,
      leaveTypeId: 2,
      year: 2031,
      type: 'SIL · Service incentive leave',
      used: '1.5',
      available: '3.5',
      availableText: '3.50',
      pendingText: '0.50',
      isAvailableNegative: false,
    })
    expect(balanceRows[1]).toMatchObject({ employee: '', employeeName: 'Cruz, Ana', available: '-2', isAvailableNegative: true })
    expect(balanceRows[2]).toMatchObject({ balanceId: null, employeeId: 4, type: 'No balances yet.', available: '—' })
    expect(buildLeaveBalanceRows(null)).toEqual([])
  })

  it('builds the employee balance rows', () => {
    const balanceRows = buildEmployeeBalanceRows({ employee: CRUZ, year: 2031, balances: [buildBalance()] })
    expect(balanceRows).toHaveLength(1)
    expect(balanceRows[0]).toMatchObject({ balanceId: 1, employeeId: 3, accrued: '5' })
    expect(buildEmployeeBalanceRows({ balances: [] })).toEqual([])
  })

  it('builds ledger rows and the carry-over line', () => {
    const entryTypes = ['accrual', 'carry_in', 'carry_out', 'expiry', 'adjustment', 'request_debit', 'cancel_credit']
    const entryRows = buildLeaveEntryRows({
      entries: entryTypes.map((entryType, entryIndex) => ({
        id: entryIndex + 1,
        entry_type: entryType,
        amount: entryIndex === 4 ? '-1.50' : '2.00',
        reason: entryIndex === 4 ? 'Fix' : null,
        actor: entryIndex === 4 ? { id: 1, name: 'Hr' } : null,
        created_at: '2031-03-01T01:00:00Z',
      })),
    })
    expect(entryRows.map((entryRow) => entryRow.typeText)).toEqual([
      'Accrual', 'Carried in', 'Carried out', 'Expired', 'Adjustment', 'Leave taken', 'Cancelled leave returned',
    ])
    expect(entryRows[4]).toMatchObject({ amountText: '-1.5', reasonText: 'Fix', actorName: 'Hr' })
    expect(entryRows[0]).toMatchObject({ amountText: '+2', reasonText: '', actorName: 'System' })
    expect(buildCarryOverResultText({ carried_count: 4, forfeited_count: 1, skipped_count: 0 })).toBe(
      'Carried 4, forfeited 1, skipped 0 (pending requests).',
    )
  })
})
