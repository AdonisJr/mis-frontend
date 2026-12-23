import { describe, it, expect } from 'vitest'
import {
  REMITTANCE_AGENCY_OPTIONS,
  REMITTANCE_DUE_COLUMNS,
  REMITTANCE_MONTH_OPTIONS,
  buildRemittanceCsv,
  buildRemittanceCsvFileName,
  buildRemittanceNote,
  buildRemittanceParams,
  buildRemittancePrintItems,
  buildRemittanceRows,
  createRemittanceFilters,
  formatRemittanceMonth,
  formatRemittanceTag,
} from '@/utils/remittanceDueDisplay.js'

function buildRemittanceDue(overrides = {}) {
  return {
    month: '2030-09',
    run_count: 2,
    rows: [
      { agency: 'sss', label: 'SSS', owed: '1000.00', paid: '400.00', due: '600.00' },
      { agency: 'philhealth', label: 'PhilHealth', owed: '500.00', paid: '650.00', due: '-150.00' },
      { agency: 'pagibig', label: 'Pag-IBIG', owed: '0.00', paid: '0.00', due: '0.00' },
      { agency: 'bir', label: 'BIR withholding tax', owed: '0.00', paid: '0.00', due: '0.00' },
      { agency: 'loans', label: 'SSS and Pag-IBIG loans', owed: '0.00', paid: '0.00', due: '0.00' },
    ],
    totals: { owed: '1500.00', paid: '1050.00', due: '450.00' },
    ...overrides,
  }
}

describe('remittanceDueDisplay', () => {
  it('mirrors the five agencies and the four columns', () => {
    expect(REMITTANCE_AGENCY_OPTIONS.map((agencyOption) => agencyOption.value)).toEqual(['sss', 'philhealth', 'pagibig', 'bir', 'loans'])
    expect(REMITTANCE_DUE_COLUMNS.map((column) => column.label)).toEqual(['Agency', 'Owed', 'Paid by vouchers', 'Due'])
    expect(REMITTANCE_MONTH_OPTIONS[8]).toEqual({ value: '9', label: 'September' })
    expect(REMITTANCE_MONTH_OPTIONS).toHaveLength(12)
  })

  it('defaults the filters to today and builds numeric params from the strings', () => {
    const remittanceFilters = createRemittanceFilters('2030-09-20')
    expect(remittanceFilters).toEqual({ year: '2030', month: '9' })
    expect(buildRemittanceParams(remittanceFilters)).toEqual({ year: 2030, month: 9 })
    expect(buildRemittanceParams({ year: '1999', month: '9' })).toBeNull()
    expect(buildRemittanceParams({ year: '2030', month: '13' })).toBeNull()
    expect(buildRemittanceParams({ year: '2030', month: '' })).toBeNull()
    expect(buildRemittanceParams(null)).toBeNull()
  })

  it('formats a month text and rejects a malformed one', () => {
    expect(formatRemittanceMonth('2030-09')).toBe('September 2030')
    expect(formatRemittanceMonth('2030-13')).toBe('')
    expect(formatRemittanceMonth('')).toBe('')
    expect(formatRemittanceMonth(null)).toBe('')
  })

  it('shows be rows in order, then a Total row, with negative amounts', () => {
    const remittanceRows = buildRemittanceRows(buildRemittanceDue())
    expect(remittanceRows.map((remittanceRow) => remittanceRow.key)).toEqual(['sss', 'philhealth', 'pagibig', 'bir', 'loans', 'total'])
    expect(remittanceRows[0]).toEqual({
      key: 'sss',
      agencyText: 'SSS',
      owedText: '₱1,000.00',
      paidText: '₱400.00',
      dueText: '₱600.00',
      isTotal: false,
    })
    expect(remittanceRows[1].dueText).toBe('−₱150.00')
    expect(remittanceRows[5]).toMatchObject({ agencyText: 'Total', dueText: '₱450.00', isTotal: true })
    expect(buildRemittanceRows(null)).toEqual([])
  })

  it('notes a month with no posted payroll and shows five zero rows', () => {
    const zeroRow = (agency, label) => ({ agency, label, owed: '0.00', paid: '0.00', due: '0.00' })
    const emptyDue = buildRemittanceDue({
      run_count: 0,
      rows: [zeroRow('sss', 'SSS'), zeroRow('philhealth', 'PhilHealth'), zeroRow('pagibig', 'Pag-IBIG'), zeroRow('bir', 'BIR'), zeroRow('loans', 'Loans')],
      totals: { owed: '0.00', paid: '0.00', due: '0.00' },
    })
    expect(buildRemittanceNote(emptyDue)).toBe('No posted payroll in September 2030.')
    expect(buildRemittanceNote(buildRemittanceDue())).toBe('')
    expect(buildRemittanceNote(null)).toBe('')
    expect(buildRemittanceRows(emptyDue).filter((remittanceRow) => remittanceRow.dueText === '₱0.00')).toHaveLength(6)
  })

  it('builds the exact CSV text and file name', () => {
    const csvText = buildRemittanceCsv(buildRemittanceDue())
    expect(csvText.split('\r\n')).toEqual([
      'Agency,Owed,Paid by vouchers,Due',
      'SSS,1000.00,400.00,600.00',
      'PhilHealth,500.00,650.00,-150.00',
      'Pag-IBIG,0.00,0.00,0.00',
      'BIR withholding tax,0.00,0.00,0.00',
      'SSS and Pag-IBIG loans,0.00,0.00,0.00',
      'Total,1500.00,1050.00,450.00',
    ])
    expect(buildRemittanceCsvFileName(buildRemittanceDue())).toBe('remittance-due-2030-09.csv')
  })

  it('builds the print items', () => {
    expect(buildRemittancePrintItems(buildRemittanceDue())).toEqual([
      { key: 'Month', label: 'Month', text: 'September 2030' },
      { key: 'Payroll runs', label: 'Payroll runs', text: '2' },
    ])
    expect(buildRemittancePrintItems(null)).toEqual([])
  })

  it('writes the voucher line tag text', () => {
    expect(formatRemittanceTag({ remittance_agency: 'sss', remittance_month: '2030-09' })).toBe('Remits SSS · September 2030')
    expect(formatRemittanceTag({ remittance_agency: 'zzz', remittance_month: '2030-09' })).toBe('Remits zzz · September 2030')
    expect(formatRemittanceTag({ remittance_agency: null, remittance_month: null })).toBe('')
    expect(formatRemittanceTag(undefined)).toBe('')
  })
})
