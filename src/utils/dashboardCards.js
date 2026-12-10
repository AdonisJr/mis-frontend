import {
  BANK_DEPOSITS_ROUTE_NAME,
  DISBURSEMENT_VOUCHERS_ROUTE_NAME,
  GENERAL_LEDGER_ROUTE_NAME,
  JOURNAL_ENTRIES_ROUTE_NAME,
  POSTING_SETTINGS_ROUTE_NAME,
} from '@/routeNames.js'
import { formatAttendanceGradeSection, formatAttendanceTime } from '@/utils/attendanceDisplay.js'
import { formatEnrollmentStudentName } from '@/utils/enrollmentDisplay.js'
import { formatPeso, formatPesoFromCents, toSignedCents } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'

const OWN_CLASSES_SCOPE = 'own_classes'
const OWN_COLLECTIONS_SCOPE = 'own'
const OWN_CLASSES_LABEL = 'Your classes'
const NOT_MAPPED_LABEL = 'Not mapped'
const NOT_MAPPED_DETAIL = 'Set it in Posting settings'
const NO_SCHOOL_YEAR_DETAIL = 'No active school year'
const MAX_RECENT_SCANS = 10
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const DAY_LABEL_FORMAT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

export const DASHBOARD_SCAN_COLUMNS = Object.freeze([
  Object.freeze({ key: 'student', label: 'Student' }),
  Object.freeze({ key: 'grade_section', label: 'Grade · Section' }),
  Object.freeze({ key: 'direction', label: 'Direction' }),
  Object.freeze({ key: 'time', label: 'Time' }),
])

function formatCountText(countValue) {
  if (!Number.isInteger(countValue) || countValue < 0) return NO_VALUE_LABEL
  return countValue.toLocaleString('en-US')
}

function startCard(cardKey, label) {
  return { key: cardKey, label, valueText: '', detailText: '', to: null }
}

function buildCountCard(baseCard, countValue) {
  return { ...baseCard, valueText: formatCountText(countValue) }
}

function formatDayText(dateText) {
  const dateMatch = DATE_PATTERN.exec(typeof dateText === 'string' ? dateText : '')
  if (dateMatch === null) return NO_VALUE_LABEL
  return DAY_LABEL_FORMAT.format(new Date(Date.UTC(Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]))))
}

export function buildAttendanceCards(attendance) {
  const attendanceSummary = attendance?.summary
  return [
    {
      ...startCard('present', 'Present'),
      valueText: formatCountText(attendanceSummary?.present),
      detailText: `Late: ${formatCountText(attendanceSummary?.late)}`,
    },
    buildCountCard(startCard('not-yet-scanned', 'Not yet scanned'), attendanceSummary?.not_yet_scanned),
    buildCountCard(startCard('enrolled', 'Enrolled'), attendanceSummary?.enrolled),
  ]
}

export function readAttendanceScopeLabel(attendance) {
  return attendance?.scope === OWN_CLASSES_SCOPE ? OWN_CLASSES_LABEL : ''
}

function buildScanRow(scan) {
  return {
    key: `scan-${scan.id}`,
    studentName: formatEnrollmentStudentName(scan.student),
    gradeSection: formatAttendanceGradeSection(scan),
    direction: scan.direction,
    timeText: formatAttendanceTime(scan.scanned_at),
  }
}

export function buildRecentScanRows(attendance) {
  const latestScans = attendance?.latest_scans
  if (!Array.isArray(latestScans)) return []
  return latestScans.slice(0, MAX_RECENT_SCANS).map(buildScanRow)
}

export function buildEnrollmentCards(enrollment) {
  const schoolYearName = enrollment?.school_year?.name
  const enrolledDetail = typeof schoolYearName === 'string' ? `SY ${schoolYearName}` : NO_SCHOOL_YEAR_DETAIL
  return [
    { ...buildCountCard(startCard('enrolled', 'Enrolled'), enrollment?.enrolled_count), detailText: enrolledDetail },
    buildCountCard(startCard('recent', 'Enrolled in the last 7 days'), enrollment?.recent_enrollment_count),
    buildCountCard(startCard('holds', 'Students on payment hold'), enrollment?.students_on_hold),
  ]
}

export function isCollectionsOwnScope(collections) {
  return collections?.scope === OWN_COLLECTIONS_SCOPE
}

function buildPaymentsDetail(countValue) {
  return `${formatCountText(countValue)} payments`
}

function buildPesoCard(baseCard, amountValue) {
  return { ...baseCard, valueText: formatPeso(amountValue) }
}

function buildOwnCollectionsCards(collections) {
  return [
    { ...buildPesoCard(startCard('my-today', 'My collections today'), collections.today?.total), detailText: buildPaymentsDetail(collections.today?.count) },
    { ...buildPesoCard(startCard('my-open', 'My open total'), collections.open_total), detailText: 'Not yet closed out' },
  ]
}

function buildSchoolCollectionsCards(collections) {
  const monthDetail = `${buildPaymentsDetail(collections.month?.count)} since ${formatDayText(collections.month?.from)}`
  return [
    { ...buildPesoCard(startCard('today', 'Collections today'), collections.today?.total), detailText: buildPaymentsDetail(collections.today?.count) },
    { ...buildPesoCard(startCard('month', 'Collections this month'), collections.month?.total), detailText: monthDetail },
    buildPesoCard(startCard('ar', 'Outstanding AR'), collections.outstanding_ar),
    buildPesoCard(startCard('government', 'Outstanding government claims'), collections.government_claims_outstanding),
  ]
}

export function buildCollectionsCards(collections) {
  return isCollectionsOwnScope(collections) ? buildOwnCollectionsCards(collections) : buildSchoolCollectionsCards(collections)
}

function formatBalanceText(balanceValue) {
  const signedCents = toSignedCents(balanceValue)
  if (signedCents === null) return NO_VALUE_LABEL
  return signedCents < 0 ? `-${formatPesoFromCents(-signedCents)}` : formatPesoFromCents(signedCents)
}

function buildCashCard(baseCard, cash) {
  if (cash?.is_mapped !== true) return { ...baseCard, valueText: NOT_MAPPED_LABEL, detailText: NOT_MAPPED_DETAIL }
  const ledgerLink = { name: GENERAL_LEDGER_ROUTE_NAME, query: { account_id: String(cash.account?.id) } }
  return {
    ...baseCard,
    valueText: formatBalanceText(cash.balance),
    detailText: `${cash.account?.code} · ${cash.account?.name}`,
    to: ledgerLink,
  }
}

function buildVoucherCard(baseCard, voucherSummary) {
  const grossText = formatPeso(voucherSummary?.gross_total)
  return {
    ...buildPesoCard(baseCard, voucherSummary?.net_total),
    detailText: `${formatCountText(voucherSummary?.count)} vouchers · Gross ${grossText}`,
    to: { name: DISBURSEMENT_VOUCHERS_ROUTE_NAME },
  }
}

export function buildAccountingCards(accounting) {
  const undeposited = accounting?.undeposited_closeouts
  return [
    buildCashCard(startCard('cash-on-hand', 'Cash on Hand'), accounting?.cash_on_hand),
    buildCashCard(startCard('cash-in-bank', 'Cash in Bank'), accounting?.cash_in_bank),
    buildVoucherCard(startCard('awaiting-approval', 'Vouchers awaiting approval'), accounting?.vouchers_awaiting_approval),
    buildVoucherCard(startCard('awaiting-release', 'Vouchers awaiting release'), accounting?.vouchers_awaiting_release),
    { ...buildCountCard(startCard('unposted', 'Unposted events'), accounting?.unposted_event_count), to: { name: POSTING_SETTINGS_ROUTE_NAME } },
    {
      ...buildCountCard(startCard('undeposited', 'Undeposited closeouts'), undeposited?.count),
      detailText: formatPeso(undeposited?.total),
      to: { name: BANK_DEPOSITS_ROUTE_NAME },
    },
    {
      ...buildCountCard(startCard('draft-entries', 'Draft journal entries'), accounting?.draft_journal_entry_count),
      to: { name: JOURNAL_ENTRIES_ROUTE_NAME },
    },
  ]
}
