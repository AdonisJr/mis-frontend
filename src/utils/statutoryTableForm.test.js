import { describe, it, expect } from 'vitest'
import {
  BRACKET_GAP_MESSAGE,
  CEILING_MESSAGE,
  EFFECTIVE_TO_ORDER_MESSAGE,
  FIRST_BRACKET_MESSAGE,
  FUND_SALARY_MESSAGE,
  LAST_BRACKET_MESSAGE,
  MISSING_FREQUENCY_MESSAGE,
  OPEN_BRACKET_MESSAGE,
  RANGE_ORDER_MESSAGE,
  ROWS_COUNT_MESSAGE,
  appendStatutoryRow,
  buildCopyPayload,
  buildFormFromVersion,
  buildPreviewPayload,
  buildTimingForm,
  buildTimingPayload,
  buildVersionPayload,
  createCopyForm,
  createPreviewForm,
  findCopyFormErrors,
  findPreviewErrors,
  findTimingErrors,
  findVersionFormErrors,
  getGroupRowOffset,
  normalizePercentText,
  removeStatutoryRowAt,
} from '@/utils/statutoryTableForm.js'
import { ROW_COLUMNS_BY_AGENCY } from '@/utils/statutoryTableDisplay.js'

function buildSssRow(rangeFrom, rangeTo) {
  return { range_from: rangeFrom, range_to: rangeTo, msc: '5000', ee_share: '250', er_share: '500', ec: '10', mpf_ee: '0', mpf_er: '0' }
}

function buildSssForm(rows) {
  return {
    agency: 'sss',
    effective_from: '2026-01-01',
    effective_to: '',
    source_circular: 'Circular 1',
    row_groups: { brackets: rows },
  }
}

function buildBirRow(rangeFrom, rangeTo) {
  return { range_from: rangeFrom, range_to: rangeTo, base_tax: '0', rate_percent: '5', excess_over: '0' }
}

function buildBirForm(groupRows) {
  const emptyGroups = { daily: [], weekly: [], semi_monthly: [], monthly: [], annual: [] }
  return {
    agency: 'bir_withholding',
    effective_from: '2026-01-01',
    effective_to: '',
    source_circular: 'RR 1',
    row_groups: { ...emptyGroups, ...groupRows },
  }
}

const VALID_SSS_ROWS = [buildSssRow('0.00', '5000.00'), buildSssRow('5000.01', '')]

describe('buildFormFromVersion', () => {
  it('keeps strings and turns null into an empty string for sss', () => {
    const version = {
      agency: 'sss',
      effective_from: '2025-01-01',
      effective_to: null,
      source_circular: 'C',
      rows: [{ ...buildSssRow('0.00', null) }],
    }
    const versionForm = buildFormFromVersion(version)
    expect(versionForm.effective_to).toBe('')
    expect(versionForm.row_groups.brackets[0].range_to).toBe('')
    expect(versionForm.row_groups.brackets[0].range_from).toBe('0.00')
  })

  it('groups BIR rows by frequency in frequency order and keeps empty groups', () => {
    const version = {
      agency: 'bir_withholding',
      rows: [
        { frequency: 'monthly', ...buildBirRow('0.00', '100.00') },
        { frequency: 'daily', ...buildBirRow('0.00', null) },
        { frequency: 'monthly', ...buildBirRow('100.01', null) },
      ],
    }
    const { row_groups: rowGroups } = buildFormFromVersion(version)
    expect(Object.keys(rowGroups)).toEqual(['daily', 'weekly', 'semi_monthly', 'monthly', 'annual'])
    expect(rowGroups.daily).toHaveLength(1)
    expect(rowGroups.weekly).toEqual([])
    expect(rowGroups.monthly.map((row) => row.range_from)).toEqual(['0.00', '100.01'])
  })
})

describe('header rules', () => {
  it('accepts effective_to equal to effective_from and refuses the day before (C10)', () => {
    const sameDay = { ...buildSssForm(VALID_SSS_ROWS), effective_to: '2026-01-01' }
    const dayBefore = { ...buildSssForm(VALID_SSS_ROWS), effective_to: '2025-12-31' }
    expect(findVersionFormErrors(sameDay)).toEqual({})
    expect(findVersionFormErrors(dayBefore).effective_to).toEqual([EFFECTIVE_TO_ORDER_MESSAGE])
  })

  it('refuses a missing or unreal effective_from', () => {
    expect(findVersionFormErrors({ ...buildSssForm(VALID_SSS_ROWS), effective_from: '' }).effective_from).toBeDefined()
    expect(findVersionFormErrors({ ...buildSssForm(VALID_SSS_ROWS), effective_from: '2026-02-30' }).effective_from).toBeDefined()
  })

  it('checks the source circular length', () => {
    const withCircular = (circular) => ({ ...buildSssForm(VALID_SSS_ROWS), source_circular: circular })
    expect(findVersionFormErrors(withCircular('  ')).source_circular).toBeDefined()
    expect(findVersionFormErrors(withCircular('a'.repeat(255)))).toEqual({})
    expect(findVersionFormErrors(withCircular('a'.repeat(256))).source_circular).toBeDefined()
  })
})

describe('bracket rules', () => {
  it('requires the first bracket to start at 0.00', () => {
    const errors = findVersionFormErrors(buildSssForm([buildSssRow('1.00', '')]))
    expect(errors['rows.0.range_from']).toEqual([FIRST_BRACKET_MESSAGE])
  })

  it('refuses a gap and an overlap on range_from and accepts +0.01 (C7)', () => {
    const gapErrors = findVersionFormErrors(buildSssForm([buildSssRow('0.00', '5000.00'), buildSssRow('5000.02', '')]))
    const overlapErrors = findVersionFormErrors(buildSssForm([buildSssRow('0.00', '5000.00'), buildSssRow('5000.00', '')]))
    expect(gapErrors['rows.1.range_from']).toEqual([BRACKET_GAP_MESSAGE])
    expect(overlapErrors['rows.1.range_from']).toEqual([BRACKET_GAP_MESSAGE])
    expect(findVersionFormErrors(buildSssForm(VALID_SSS_ROWS))).toEqual({})
  })

  it('refuses an open middle row, a closed last row and To below From on range_to', () => {
    const openMiddle = findVersionFormErrors(buildSssForm([buildSssRow('0.00', ''), buildSssRow('0.01', '')]))
    const closedLast = findVersionFormErrors(buildSssForm([buildSssRow('0.00', '5000.00')]))
    const belowFrom = findVersionFormErrors(buildSssForm([buildSssRow('0.00', '5000.00'), buildSssRow('5000.01', '4000.00')]))
    expect(openMiddle['rows.0.range_to']).toEqual([OPEN_BRACKET_MESSAGE])
    expect(closedLast['rows.0.range_to']).toEqual([LAST_BRACKET_MESSAGE])
    expect(belowFrom['rows.1.range_to']).toEqual([LAST_BRACKET_MESSAGE])
    const belowFromMiddle = findVersionFormErrors(
      buildSssForm([buildSssRow('0.00', '5000.00'), buildSssRow('5000.01', '4000.00'), buildSssRow('4000.01', '')]),
    )
    expect(belowFromMiddle['rows.1.range_to']).toEqual([RANGE_ORDER_MESSAGE])
  })

  it('accepts To equal to From', () => {
    const equalTo = buildSssForm([buildSssRow('0.00', '0.00'), buildSssRow('0.01', '')])
    expect(findVersionFormErrors(equalTo)).toEqual({})
  })
})

describe('cell rules', () => {
  it('validates money cells', () => {
    const errorFor = (amount) => findVersionFormErrors(buildSssForm([{ ...buildSssRow('0.00', ''), msc: amount }]))['rows.0.msc']
    expect(errorFor('abc')).toBeDefined()
    expect(errorFor('-1')).toBeDefined()
    expect(errorFor('1.234')).toBeDefined()
    expect(errorFor('1000000000.00')).toBeDefined()
    expect(errorFor('999999999.99')).toBeUndefined()
  })

  it('validates and normalises percents (C9)', () => {
    expect(normalizePercentText('5')).toBe('5.00')
    expect(normalizePercentText('100')).toBe('100.00')
    expect(normalizePercentText('0')).toBe('0.00')
    expect(normalizePercentText('5.5')).toBe('5.50')
    expect(normalizePercentText('5.555')).toBeNull()
    expect(normalizePercentText('100.01')).toBeNull()
    expect(normalizePercentText('-1')).toBeNull()
  })
})

describe('single-row and BIR rules', () => {
  it('refuses an income ceiling equal to the floor and a fund salary equal to the low ceiling', () => {
    const philhealth = {
      ...buildSssForm([{ rate_percent: '5', income_floor: '10000', income_ceiling: '10000' }]),
      agency: 'philhealth',
    }
    const pagibig = {
      ...buildSssForm([
        { low_salary_ceiling: '1500', ee_low_rate_percent: '1', ee_rate_percent: '2', er_rate_percent: '2', max_fund_salary: '1500' },
      ]),
      agency: 'pagibig',
    }
    expect(findVersionFormErrors(philhealth)['rows.0.income_ceiling']).toEqual([CEILING_MESSAGE])
    expect(findVersionFormErrors(pagibig)['rows.0.max_fund_salary']).toEqual([FUND_SALARY_MESSAGE])
    philhealth.row_groups.brackets[0].income_ceiling = '10000.01'
    expect(findVersionFormErrors(philhealth)).toEqual({})
  })

  it('accepts excess_over equal to the start and refuses above it', () => {
    const withExcess = (excess) =>
      findVersionFormErrors(buildBirForm({ ...fullBirGroups(), monthly: [{ ...buildBirRow('0.00', ''), excess_over: excess }] }))
    expect(withExcess('0.00')).toEqual({})
    expect(withExcess('1.00')['rows.3.excess_over']).toBeDefined()
  })

  it('offsets BIR keys by the earlier group row counts and flags a missing frequency (C8, C17)', () => {
    const birForm = buildBirForm({
      daily: [buildBirRow('0.00', '')],
      weekly: [buildBirRow('0.00', '')],
      semi_monthly: [buildBirRow('0.00', '')],
      monthly: [buildBirRow('1.00', '')],
    })
    expect(getGroupRowOffset(birForm, 'monthly')).toBe(3)
    const errors = findVersionFormErrors(birForm)
    expect(errors['rows.3.range_from']).toEqual([FIRST_BRACKET_MESSAGE])
    expect(errors.rows).toEqual([MISSING_FREQUENCY_MESSAGE])
  })

  it('refuses more than 200 rows', () => {
    const manyRows = Array.from({ length: 201 }, () => buildSssRow('0.00', ''))
    expect(findVersionFormErrors(buildSssForm(manyRows)).rows).toEqual([ROWS_COUNT_MESSAGE])
  })
})

function fullBirGroups() {
  const oneRow = () => [buildBirRow('0.00', '')]
  return { daily: oneRow(), weekly: oneRow(), semi_monthly: oneRow(), monthly: oneRow(), annual: oneRow() }
}

describe('payloads', () => {
  it('builds the exact update payload with conversions', () => {
    const versionForm = buildSssForm([{ ...buildSssRow('0', '5000'), msc: '5250' }, buildSssRow('5000.01', '')])
    const versionPayload = buildVersionPayload(versionForm)
    expect(Object.keys(versionPayload)).toEqual(['effective_from', 'effective_to', 'source_circular', 'rows'])
    expect(versionPayload.effective_to).toBeNull()
    expect(versionPayload.rows[0]).toEqual({
      range_from: '0.00',
      range_to: '5000.00',
      msc: '5250.00',
      ee_share: '250.00',
      er_share: '500.00',
      ec: '10.00',
      mpf_ee: '0.00',
      mpf_er: '0.00',
    })
    expect(versionPayload.rows[1].range_to).toBeNull()
  })

  it('leads BIR rows with the frequency and flattens in frequency order (C16)', () => {
    const birForm = buildBirForm(fullBirGroups())
    const { rows } = buildVersionPayload(birForm)
    expect(rows.map((row) => row.frequency)).toEqual(['daily', 'weekly', 'semi_monthly', 'monthly', 'annual'])
    expect(Object.keys(rows[0])).toEqual(['frequency', 'range_from', 'range_to', 'base_tax', 'rate_percent', 'excess_over'])
    expect(rows[0].rate_percent).toBe('5.00')
  })
})

describe('row helpers', () => {
  it('appends rows and never removes the last one', () => {
    const columns = ROW_COLUMNS_BY_AGENCY.philhealth
    const oneRow = [{ rate_percent: '5', income_floor: '1', income_ceiling: '2' }]
    expect(appendStatutoryRow(oneRow, columns)).toHaveLength(2)
    expect(appendStatutoryRow(oneRow, columns)[1]).toEqual({ rate_percent: '', income_floor: '', income_ceiling: '' })
    expect(removeStatutoryRowAt(oneRow, 0)).toHaveLength(1)
    expect(removeStatutoryRowAt([...oneRow, ...oneRow], 0)).toHaveLength(1)
  })
})

describe('copy, preview and timing forms', () => {
  it('validates the copy form and builds the exact payload', () => {
    const sourceVersion = { id: 5, source_circular: 'Old circular' }
    const copyForm = createCopyForm(sourceVersion)
    expect(copyForm).toEqual({ effective_from: '', effective_to: '', source_circular: 'Old circular' })
    expect(findCopyFormErrors(copyForm).effective_from).toBeDefined()
    const filledForm = { ...copyForm, effective_from: '2027-01-01' }
    expect(findCopyFormErrors(filledForm)).toEqual({})
    expect(buildCopyPayload(sourceVersion, filledForm)).toEqual({
      copy_from_version_id: 5,
      effective_from: '2027-01-01',
      effective_to: null,
      source_circular: 'Old circular',
    })
  })

  it('validates the preview form and builds the exact payload', () => {
    const previewForm = createPreviewForm('2026-12-11')
    expect(previewForm.frequency).toBe('monthly')
    expect(findPreviewErrors({ ...previewForm, monthly_basic_salary: '0' }).monthly_basic_salary).toBeDefined()
    expect(findPreviewErrors({ ...previewForm, monthly_basic_salary: '25000', frequency: 'weekly' }).frequency).toBeDefined()
    const validForm = { ...previewForm, monthly_basic_salary: '25000' }
    expect(findPreviewErrors(validForm)).toEqual({})
    expect(buildPreviewPayload(validForm)).toEqual({ monthly_basic_salary: '25000.00', pay_date: '2026-12-11', frequency: 'monthly' })
  })

  it('builds, validates and sends the timing form', () => {
    const timingForm = buildTimingForm([{ contribution: 'sss', timing: 'first', updated_at: 'x' }])
    expect(timingForm).toEqual({ sss: 'first', philhealth: 'second', pagibig: 'second' })
    expect(findTimingErrors({ ...timingForm, pagibig: 'never' }).pagibig).toBeDefined()
    expect(findTimingErrors(timingForm)).toEqual({})
    expect(buildTimingPayload({ ...timingForm, extra: 'x' })).toEqual({ sss: 'first', philhealth: 'second', pagibig: 'second' })
  })
})
