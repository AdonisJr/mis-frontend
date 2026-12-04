import { formatDisplayDate } from '@/utils/dateDisplay.js'
import { formatPeso } from '@/utils/moneyDisplay.js'
import { NO_VALUE_LABEL } from '@/utils/sectionDisplay.js'
import { toRecordId } from '@/utils/sectionForm.js'

export const CASH_IN_BANK_PURPOSE = 'cash_in_bank'

export const BANK_DEPOSIT_COLUMNS = Object.freeze(
  [
    { key: 'deposit_number', label: 'Deposit no.' },
    { key: 'deposit_date', label: 'Date' },
    { key: 'bank_account', label: 'Bank account' },
    { key: 'slip_reference', label: 'Slip no.' },
    { key: 'amount', label: 'Amount' },
    { key: 'recorded_by', label: 'Recorded by' },
    { key: 'status', label: 'Status' },
  ].map((column) => Object.freeze(column)),
)

export const UNDEPOSITED_COLUMNS = Object.freeze(
  [
    { key: 'business_date', label: 'Business date' },
    { key: 'cashier', label: 'Cashier' },
    { key: 'counted_total', label: 'Counted' },
    { key: 'deposited_total', label: 'Deposited' },
    { key: 'remaining_amount', label: 'Remaining' },
  ].map((column) => Object.freeze(column)),
)

function isRecordObject(record) {
  return record !== null && typeof record === 'object'
}

export function buildUndepositedRows(closeoutRows) {
  if (!Array.isArray(closeoutRows)) return []
  return closeoutRows.map((closeoutRow) => ({
    key: closeoutRow.id,
    closeoutId: closeoutRow.id,
    businessDateText: formatDisplayDate(closeoutRow.business_date),
    cashierName: closeoutRow.cashier?.name ?? NO_VALUE_LABEL,
    countedText: formatPeso(closeoutRow.counted_total),
    depositedText: formatPeso(closeoutRow.deposited_total),
    remainingText: formatPeso(closeoutRow.remaining_amount),
  }))
}

export function readUndepositedTotalText(undepositedResponse) {
  return formatPeso(undepositedResponse?.undeposited_total)
}

export function findDefaultBankAccountId(postingMappings) {
  if (!Array.isArray(postingMappings)) return null
  const cashInBankMapping = postingMappings.find((postingMapping) => postingMapping?.purpose === CASH_IN_BANK_PURPOSE)
  return toRecordId(cashInBankMapping?.account?.id)
}

function buildSlipRow(depositCloseout) {
  return {
    key: depositCloseout.id,
    cashierName: depositCloseout.cashier?.name ?? NO_VALUE_LABEL,
    dateText: formatDisplayDate(depositCloseout.business_date),
    cashText: formatPeso(depositCloseout.cash_amount),
    checkText: formatPeso(depositCloseout.check_amount),
    amountText: formatPeso(depositCloseout.amount),
  }
}

export function buildDepositSlipRows(bankDeposit) {
  const depositCloseouts = isRecordObject(bankDeposit) ? bankDeposit.closeouts : null
  return {
    rows: Array.isArray(depositCloseouts) ? depositCloseouts.map(buildSlipRow) : [],
    totals: {
      cashText: formatPeso(bankDeposit?.cash_amount),
      checkText: formatPeso(bankDeposit?.check_amount),
      amountText: formatPeso(bankDeposit?.amount),
    },
  }
}

export function buildDepositVoidPromptText(bankDeposit) {
  if (!isRecordObject(bankDeposit)) return ''
  return `Void ${bankDeposit.deposit_number} for ${formatPeso(bankDeposit.amount)}? The deposit stays on record as voided and its amount returns to the undeposited collections.`
}
