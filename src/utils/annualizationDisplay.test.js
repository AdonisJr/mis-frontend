import { describe, it, expect } from 'vitest'
import {
  ANNUALIZATION_COLUMNS,
  PREVIOUS_EMPLOYER_COLUMNS,
  TAX_ANNUALIZATION_COLUMNS,
  buildAnnualizationParams,
  buildAnnualizationPickerOptions,
  buildAnnualizationRows,
  buildPreviousEmployerRows,
  buildTaxAnnualizationRows,
  getAdjustmentChip,
} from '@/utils/annualizationDisplay.js'

function buildEmployeeRow(employeeId, overrides) {
  return {
    employee: { id: employeeId, employee_no: `E-${employeeId}`, last_name: 'Reyes', first_name: 'Ana', department: 'Math' },
    present_taxable_compensation: '300000.00',
    present_tax_withheld: '20000.00',
    previous_taxable_compensation: '0.00',
    previous_tax_withheld: '0.00',
    annual_taxable_compensation: '300000.00',
    annual_tax_due: '20000.00',
    total_tax_withheld: '20000.00',
    additional_tax: '0.00',
    tax_refund: '0.00',
    has_previous_employer: false,
    has_open_runs: false,
    stored: null,
    ...overrides,
  }
}

describe('annualizationDisplay', () => {
  it('has the preview, result and income columns', () => {
    expect(ANNUALIZATION_COLUMNS.map((column) => column.key)).toEqual([
      'employee',
      'present_taxable_compensation',
      'present_tax_withheld',
      'previous_taxable_compensation',
      'previous_tax_withheld',
      'annual_taxable_compensation',
      'annual_tax_due',
      'total_tax_withheld',
      'adjustment',
      'status',
    ])
    expect(TAX_ANNUALIZATION_COLUMNS).toHaveLength(8)
    expect(PREVIOUS_EMPLOYER_COLUMNS).toHaveLength(6)
  })

  it('shows additional tax as a warning, a refund as success and nothing as no change', () => {
    expect(getAdjustmentChip({ additional_tax: '1500.50', tax_refund: '0.00' })).toMatchObject({ label: 'Additional tax', amountText: '₱1,500.50' })
    expect(getAdjustmentChip({ additional_tax: '0.00', tax_refund: '800.00' })).toMatchObject({ label: 'Refund', amountText: '₱800.00' })
    expect(getAdjustmentChip({ additional_tax: '0.00', tax_refund: '0.00' })).toMatchObject({ label: 'No change', amountText: '—' })
    expect(getAdjustmentChip(null).label).toBe('No change')
  })

  it('builds rows with the open-runs chip, the previous-employer text and the applied run', () => {
    const [plainRow, flaggedRow] = buildAnnualizationRows([
      buildEmployeeRow(1),
      buildEmployeeRow(2, {
        has_open_runs: true,
        has_previous_employer: true,
        stored: { payroll_run_id: 9, run_number: 'PR-000009' },
        additional_tax: '10.00',
      }),
    ])
    expect(plainRow).toMatchObject({ key: 'employee-1', employeeText: 'E-1 · Reyes, Ana', openRunsChip: null, previousEmployerText: '', storedRunId: null, storedText: '' })
    expect(plainRow.annualTaxText).toBe('₱20,000.00')
    expect(flaggedRow.openRunsChip.label).toBe('Open runs')
    expect(flaggedRow).toMatchObject({ previousEmployerText: 'Has previous employer', storedRunId: 9, storedText: 'Applied in PR-000009' })
    expect(flaggedRow.employee.id).toBe(2)
    expect(buildAnnualizationRows(undefined)).toEqual([])
  })

  it('builds the params with the page, a valid year and a search', () => {
    expect(buildAnnualizationParams({ year: '2026', search: ' ana ', page: 2 })).toEqual({ page: 2, year: 2026, search: 'ana' })
    expect(buildAnnualizationParams({ year: 'x', search: '', page: 0 })).toEqual({ page: 1 })
  })

  it('builds stored result rows with the run and the adjustment', () => {
    const [resultRow] = buildTaxAnnualizationRows([
      {
        id: 4,
        employee: { id: 1, employee_no: 'E-1', last_name: 'Reyes', first_name: 'Ana' },
        year: 2026,
        annual_taxable_compensation: '300000.00',
        annual_tax_due: '20000.00',
        total_tax_withheld: '18000.00',
        additional_tax: '2000.00',
        tax_refund: '0.00',
        payroll_run: { id: 9, run_number: 'PR-000009' },
        updated_at: null,
      },
    ])
    expect(resultRow).toMatchObject({ key: 'result-4', yearText: '2026', runId: 9, runText: 'PR-000009', updatedAtText: '—' })
    expect(resultRow.adjustmentChip.label).toBe('Additional tax')
  })

  it('builds income rows with a dash for a missing TIN', () => {
    const [incomeRow] = buildPreviousEmployerRows([
      { id: 3, year: 2026, employer_name: 'Acme', employer_tin: null, taxable_compensation: '1000.00', non_taxable_compensation: '0.00', tax_withheld: '50.00' },
    ])
    expect(incomeRow).toMatchObject({ key: 'income-3', yearText: '2026', employerName: 'Acme', employerTinText: '—', taxableText: '₱1,000.00' })
    expect(incomeRow.income.id).toBe(3)
  })

  it('offers only usable annualization employees ticked, with the reason for the rest', () => {
    const employeeRows = [
      buildEmployeeRow(1),
      buildEmployeeRow(2, { has_open_runs: true, stored: { payroll_run_id: 9, run_number: null } }),
      buildEmployeeRow(3, { stored: { payroll_run_id: 9, run_number: 'PR-000009' } }),
    ]
    const pickerOptions = buildAnnualizationPickerOptions(employeeRows, new Set([1, 2, 3]))
    expect(pickerOptions[0]).toMatchObject({ value: '1', isUsable: true, reasonText: '' })
    expect(pickerOptions[1]).toMatchObject({ isUsable: false, label: 'E-2 · Reyes, Ana — has open runs' })
    expect(pickerOptions[2]).toMatchObject({ isUsable: false, label: 'E-3 · Reyes, Ana — already applied' })
  })

  it('leaves a non-active employee out of the picker', () => {
    const pickerOptions = buildAnnualizationPickerOptions([buildEmployeeRow(1), buildEmployeeRow(2)], new Set([2]))
    expect(pickerOptions.map((option) => option.value)).toEqual(['2'])
    expect(buildAnnualizationPickerOptions([buildEmployeeRow(1)], [1])).toEqual([])
  })
})
