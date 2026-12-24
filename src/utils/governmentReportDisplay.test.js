import { describe, it, expect } from 'vitest'
import {
  EMPLOYER_INCOMPLETE_NOTE,
  TIE_OUT_NOT_MAPPED_MESSAGE,
  buildCsvNameCells,
  buildEmployerNotice,
  buildEmployerPrintItems,
  buildPayrollTieOutPanel,
  formatCsvDate,
  formatCsvIdNumber,
  formatEmployerTin,
  hasEmployeeRows,
  mergeFilingEmployees,
} from '@/utils/governmentReportDisplay.js'
import { TIE_OUT_CHIPS } from '@/utils/arAgingDisplay.js'

const EMPLOYER = {
  registered_name: 'SRPHS Inc.',
  address: '1 Lagoon St.',
  zip_code: '1000',
  tin: '123-456-789',
  branch_code: '000',
  rdo_code: '21A',
  sss_employer_no: '12-3456789-0',
  philhealth_pen: null,
  pagibig_employer_id: '1234-5678-9012',
  signatory_name: 'Ana Cruz',
  signatory_title: 'Principal',
  is_complete: true,
}

function buildTieOutRow(overrides = {}) {
  return {
    key: 'contributions',
    label: 'SSS, PhilHealth and Pag-IBIG contributions',
    accounts: [{ code: '2110', name: 'SSS, PhilHealth and Pag-IBIG Payable' }],
    report_total: '1000.00',
    ledger_total: '1000.00',
    difference: '0.00',
    is_mapped: true,
    ...overrides,
  }
}

describe('governmentReportDisplay', () => {
  it('keeps separated staff, dedupes and sorts the filing employees', () => {
    const activeResponse = { employees: [{ id: 2, last_name: 'Reyes', first_name: 'Ana' }, { id: 1, last_name: 'Cruz', first_name: 'Ben' }] }
    const separatedResponse = { employees: [{ id: 3, last_name: 'Abad', first_name: 'Cy' }, { id: 1, last_name: 'Cruz', first_name: 'Ben' }] }
    const mergedEmployees = mergeFilingEmployees([activeResponse, { employees: [] }, separatedResponse])
    expect(mergedEmployees.map((employee) => employee.id)).toEqual([3, 1, 2])
    expect(mergeFilingEmployees(null)).toEqual([])
  })

  it('builds the employer header items per agency with a dash for blanks', () => {
    expect(buildEmployerPrintItems(EMPLOYER, 'sss').map((item) => [item.label, item.text])).toEqual([
      ['Employer', 'SRPHS Inc.'],
      ['Address', '1 Lagoon St. 1000'],
      ['SSS employer no.', '12-3456789-0'],
    ])
    expect(buildEmployerPrintItems(EMPLOYER, 'philhealth')[2]).toMatchObject({ label: 'PhilHealth PEN', text: '—' })
    expect(buildEmployerPrintItems(EMPLOYER, 'bir').slice(2).map((item) => [item.label, item.text])).toEqual([
      ['TIN', '123-456-789-000'],
      ['RDO', '21A'],
    ])
    expect(buildEmployerPrintItems(null, 'pagibig').map((item) => item.text)).toEqual(['—', '—', '—'])
  })

  it('shows the incomplete notice only when the profile is not complete', () => {
    expect(buildEmployerNotice({ ...EMPLOYER, is_complete: false })).toBe(EMPLOYER_INCOMPLETE_NOTE)
    expect(buildEmployerNotice(null)).toBe(EMPLOYER_INCOMPLETE_NOTE)
    expect(buildEmployerNotice(EMPLOYER)).toBe('')
  })

  it('joins the tin and the branch code', () => {
    expect(formatEmployerTin(EMPLOYER)).toBe('123-456-789-000')
    expect(formatEmployerTin({ tin: null, branch_code: null })).toBe('')
  })

  it('uppercases csv names and appends the suffix to the first name', () => {
    expect(buildCsvNameCells({ last_name: 'Dela Cruz', first_name: ' juan ', middle_name: 'm', suffix: 'Jr.' })).toEqual({
      last_name: 'DELA CRUZ',
      first_name: 'JUAN JR.',
      middle_name: 'M',
    })
    expect(buildCsvNameCells({ last_name: 'Cruz', first_name: 'Ana', middle_name: null, suffix: null }).middle_name).toBe('')
  })

  it('writes csv id numbers as digits only', () => {
    expect(formatCsvIdNumber('34-1234567-8')).toBe('3412345678')
    expect(formatCsvIdNumber(null)).toBe('')
  })

  it('writes csv dates as MM/DD/YYYY and blanks null or malformed ones', () => {
    expect(formatCsvDate('2030-09-30')).toBe('09/30/2030')
    expect(formatCsvDate(null)).toBe('')
    expect(formatCsvDate('30/09/2030')).toBe('')
  })

  it('shows a tied-out panel with zero rows', () => {
    const tiedPanel = buildPayrollTieOutPanel([buildTieOutRow(), buildTieOutRow({ key: 'withholding_tax' }), buildTieOutRow({ key: 'loans' })])
    expect(tiedPanel.chip).toBe(TIE_OUT_CHIPS.tied)
    expect(tiedPanel.rows).toHaveLength(3)
    expect(tiedPanel.rows[0]).toMatchObject({
      accountText: '2110 SSS, PhilHealth and Pag-IBIG Payable',
      reportText: '₱1,000.00',
      differenceText: '₱0.00',
      hasDifference: false,
    })
    expect(tiedPanel.message).toBe('')
  })

  it('flags a difference, an unmapped row and ignores a non-array', () => {
    const differencePanel = buildPayrollTieOutPanel([buildTieOutRow({ difference: '-150.00', ledger_total: '1150.00' })])
    expect(differencePanel.chip).toBe(TIE_OUT_CHIPS.difference)
    expect(differencePanel.rows[0]).toMatchObject({ differenceText: '−₱150.00', hasDifference: true })
    const unmappedPanel = buildPayrollTieOutPanel([buildTieOutRow({ is_mapped: false, ledger_total: null, difference: null })])
    expect(unmappedPanel.chip).toBe(TIE_OUT_CHIPS.notMapped)
    expect(unmappedPanel.message).toBe(TIE_OUT_NOT_MAPPED_MESSAGE)
    expect(unmappedPanel.rows[0]).toMatchObject({ ledgerText: '—', differenceText: '—', hasDifference: false })
    expect(buildPayrollTieOutPanel(null)).toBeNull()
  })

  it('tells a hidden employee list (null) from an empty one', () => {
    expect(hasEmployeeRows({ employees: null })).toBe(false)
    expect(hasEmployeeRows({ employees: [] })).toBe(true)
    expect(hasEmployeeRows(null)).toBe(false)
  })
})
