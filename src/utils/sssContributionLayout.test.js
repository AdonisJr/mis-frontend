import { describe, it, expect } from 'vitest'
import {
  SSS_CONTRIBUTION_COLUMNS,
  SSS_CONTRIBUTION_SCREEN_COLUMNS,
  buildSssContributionCsv,
  buildSssContributionCsvFileName,
  buildSssContributionRows,
} from '@/utils/sssContributionLayout.js'

const ZERO_TOTALS = { ee_share: '0.00', mpf_ee: '0.00', ee_total: '0.00', er_share: '0.00', mpf_er: '0.00', ec: '0.00', er_total: '0.00', total: '0.00' }

function buildReport(overrides = {}) {
  return {
    month: '2030-09',
    run_count: 1,
    employee_count: 1,
    employees: [
      {
        employee: { id: 7, last_name: '=SUM(A1)', first_name: 'Juan', middle_name: 'Dela "Nick"', suffix: 'Jr.' },
        sss_no: '34-1234567-8',
        msc: '20000.00',
        ee_share: '900.00',
        mpf_ee: '0.00',
        ee_total: '900.00',
        er_share: '1900.00',
        mpf_er: '0.00',
        ec: '30.00',
        er_total: '1930.00',
        total: '2830.00',
      },
    ],
    totals: { ee_share: '900.00', mpf_ee: '0.00', ee_total: '900.00', er_share: '1900.00', mpf_er: '0.00', ec: '30.00', er_total: '1930.00', total: '2830.00' },
    ...overrides,
  }
}

describe('sssContributionLayout', () => {
  it('lists the columns in the agency order', () => {
    expect(SSS_CONTRIBUTION_COLUMNS.map((column) => column.key)).toEqual([
      'sss_no', 'last_name', 'first_name', 'middle_name', 'msc', 'ee_share', 'mpf_ee', 'ee_total', 'er_share', 'mpf_er', 'ec', 'er_total', 'total',
    ])
    expect(SSS_CONTRIBUTION_COLUMNS[0].label).toBe('SS Number')
    expect(SSS_CONTRIBUTION_SCREEN_COLUMNS.map((column) => column.key).slice(0, 3)).toEqual(['sss_no', 'name', 'msc'])
  })

  it('writes the exact csv text with guarded, uppercased names and digit-only ids', () => {
    expect(buildSssContributionCsv(buildReport())).toBe(
      [
        'SS Number,Last Name,First Name,Middle Name,MSC,EE Share,MPF EE,EE Total,ER Share,MPF ER,EC,ER Total,Total',
        `3412345678,'=SUM(A1),JUAN JR.,"DELA ""NICK""",20000.00,900.00,0.00,900.00,1900.00,0.00,30.00,1930.00,2830.00`,
      ].join('\r\n'),
    )
  })

  it('builds screen rows with a total row that shows a dash for MSC', () => {
    const screenRows = buildSssContributionRows(buildReport())
    expect(screenRows.map((screenRow) => screenRow.key)).toEqual(['employee-7', 'total'])
    expect(screenRows[0]).toMatchObject({ name: '=SUM(A1), Juan Dela "Nick" Jr.', sss_no: '34-1234567-8', msc: '₱20,000.00', isTotal: false })
    expect(screenRows[1]).toMatchObject({ name: 'Total', msc: '—', total: '₱2,830.00', sss_no: '', isTotal: true })
  })

  it('keeps only the total row and an empty csv when employees are hidden, and handles a zero month', () => {
    const hiddenReport = buildReport({ employees: null })
    expect(buildSssContributionRows(hiddenReport).map((screenRow) => screenRow.key)).toEqual(['total'])
    expect(buildSssContributionCsv(hiddenReport)).toBe('')
    const zeroReport = buildReport({ run_count: 0, employees: [], totals: ZERO_TOTALS })
    expect(buildSssContributionRows(zeroReport)[0].total).toBe('₱0.00')
    expect(buildSssContributionCsv(zeroReport).split('\r\n')).toHaveLength(1)
    expect(buildSssContributionRows(null)).toEqual([])
  })

  it('names the csv file after the month', () => {
    expect(buildSssContributionCsvFileName(buildReport())).toBe('sss-contribution-list-2030-09.csv')
  })
})
