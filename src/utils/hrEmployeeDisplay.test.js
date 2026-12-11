import { describe, it, expect } from 'vitest'
import {
  CIVIL_STATUS_OPTIONS,
  EMPLOYMENT_STATUS_OPTIONS,
  EMPLOYMENT_TYPE_OPTIONS,
  HR_EMPLOYEE_COLUMNS,
  PAYMENT_METHOD_OPTIONS,
  PAY_BASIS_OPTIONS,
  SEX_OPTIONS,
  buildEmployeeDeleteMessage,
  buildEmployeeOptionLabel,
  buildEmploymentRows,
  buildPayRows,
  buildPersonalRows,
  buildUnlinkMessage,
  formatCurrentRate,
  formatEmployeeName,
  getEmploymentStatusChip,
  getOptionLabel,
  isSeparatedEmployee,
} from '@/utils/hrEmployeeDisplay.js'

const EMPLOYEE = {
  id: 4,
  employee_no: 'EMP-0001',
  last_name: 'Dela Cruz',
  first_name: 'Juan',
  middle_name: 'Santos',
  suffix: 'Jr.',
  sex: 'male',
  birth_date: '1990-05-04',
  civil_status: 'single',
  address: null,
  contact: '09171234567',
  personal_email: null,
  emergency_contact_name: 'Ana',
  emergency_contact_relationship: 'Sister',
  emergency_contact_number: '09170000000',
  department: { id: 1, name: 'Science' },
  position: null,
  employment_type: 'regular',
  employment_status: 'active',
  hire_date: '2020-06-01',
  regularization_date: null,
  separation_date: null,
  separation_reason: null,
  pay_basis: 'monthly',
  current_rate: { rate: '25000.00', pay_basis: 'monthly', effective_date: '2026-01-01' },
  payment_method: 'bank',
  bank_name: 'BDO',
  is_substituted_filing: true,
  is_minimum_wage_earner: false,
  user: { id: 2, name: 'Juan', email: 'juan@example.com' },
}

describe('option catalogs and columns', () => {
  it('are frozen mirrors of the backend values', () => {
    expect(SEX_OPTIONS.map((option) => option.value)).toEqual(['male', 'female'])
    expect(CIVIL_STATUS_OPTIONS.map((option) => option.value)).toEqual(['single', 'married', 'widowed', 'separated'])
    expect(EMPLOYMENT_TYPE_OPTIONS.map((option) => option.value)).toEqual([
      'regular',
      'probationary',
      'contractual',
      'part_time',
    ])
    expect(EMPLOYMENT_STATUS_OPTIONS.map((option) => option.value)).toEqual(['active', 'on_leave', 'separated'])
    expect(PAY_BASIS_OPTIONS.map((option) => option.value)).toEqual(['monthly', 'daily', 'hourly'])
    expect(PAYMENT_METHOD_OPTIONS.map((option) => option.value)).toEqual(['bank', 'cash', 'check'])
    expect(Object.isFrozen(SEX_OPTIONS)).toBe(true)
    expect(HR_EMPLOYEE_COLUMNS.map((column) => column.key)).toEqual([
      'employee_no',
      'name',
      'department',
      'position',
      'employment_type',
      'employment_status',
    ])
  })
})

describe('getOptionLabel', () => {
  it('returns the label, the raw value or the empty label', () => {
    expect(getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, 'part_time')).toBe('Part time')
    expect(getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, 'odd')).toBe('odd')
    expect(getOptionLabel(EMPLOYMENT_TYPE_OPTIONS, null)).toBe('—')
  })
})

describe('getEmploymentStatusChip', () => {
  it('maps the three statuses to words and colours', () => {
    expect(getEmploymentStatusChip('active')).toEqual({ label: 'Active', colorClass: 'bg-success-soft text-success' })
    expect(getEmploymentStatusChip('on_leave').label).toBe('On leave')
    expect(getEmploymentStatusChip('separated').colorClass).toBe('bg-neutral-soft text-neutral')
  })
})

describe('formatCurrentRate', () => {
  it('shows the peso rate with its unit or the empty label', () => {
    expect(formatCurrentRate(EMPLOYEE.current_rate)).toBe('₱25,000.00 / month')
    expect(formatCurrentRate({ rate: '120.50', pay_basis: 'hourly' })).toBe('₱120.50 / hour')
    expect(formatCurrentRate(null)).toBe('—')
  })
})

describe('detail rows', () => {
  it('builds the personal rows incl. the emergency contact', () => {
    const personalRows = buildPersonalRows(EMPLOYEE)
    expect(personalRows).toContainEqual({ label: 'Emergency relationship', value: 'Sister' })
    expect(personalRows).toContainEqual({ label: 'Emergency number', value: '09170000000' })
    expect(personalRows).toContainEqual({ label: 'Birth date', value: 'May 4, 1990' })
    expect(personalRows).toContainEqual({ label: 'Address', value: '—' })
  })

  it('builds the employment rows', () => {
    const employmentRows = buildEmploymentRows(EMPLOYEE)
    expect(employmentRows).toContainEqual({ label: 'Department', value: 'Science' })
    expect(employmentRows).toContainEqual({ label: 'Position', value: '—' })
    expect(employmentRows).toContainEqual({ label: 'Employment type', value: 'Regular' })
  })

  it('builds the pay rows without the sensitive bank account', () => {
    const payRows = buildPayRows(EMPLOYEE)
    expect(payRows).toContainEqual({ label: 'Current rate', value: '₱25,000.00 / month' })
    expect(payRows).toContainEqual({ label: 'Substituted filing', value: 'Yes' })
    expect(payRows).toContainEqual({ label: 'Minimum wage earner', value: 'No' })
    expect(payRows.some((payRow) => payRow.label.startsWith('Bank account'))).toBe(false)
  })
})

describe('messages and labels', () => {
  it('builds the picker label, the delete message and the unlink message', () => {
    expect(buildEmployeeOptionLabel(EMPLOYEE)).toBe('EMP-0001 — Dela Cruz, Juan Santos Jr.')
    expect(buildEmployeeDeleteMessage(EMPLOYEE)).toContain('EMP-0001')
    expect(buildUnlinkMessage(EMPLOYEE)).toContain('juan@example.com')
    expect(buildEmployeeDeleteMessage(null)).toBe('')
    expect(buildUnlinkMessage(null)).toBe('')
  })
})

describe('formatEmployeeName and isSeparatedEmployee', () => {
  it('builds Last, First Middle Suffix and skips blank parts', () => {
    expect(formatEmployeeName(EMPLOYEE)).toBe('Dela Cruz, Juan Santos Jr.')
    expect(formatEmployeeName({ last_name: 'Cruz', first_name: 'Ana', middle_name: null, suffix: null })).toBe(
      'Cruz, Ana',
    )
    expect(formatEmployeeName({ last_name: 'Cruz', first_name: '' })).toBe('Cruz')
    expect(formatEmployeeName(null)).toBe('')
  })

  it('flags only a separated employee', () => {
    expect(isSeparatedEmployee({ employment_status: 'separated' })).toBe(true)
    expect(isSeparatedEmployee({ employment_status: 'on_leave' })).toBe(false)
    expect(isSeparatedEmployee(null)).toBe(false)
  })
})
