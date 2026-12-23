import http from '@/services/http.js'

const TRIAL_BALANCE_PATH = '/reports/trial-balance'
const INCOME_STATEMENT_PATH = '/reports/income-statement'
const BALANCE_SHEET_PATH = '/reports/balance-sheet'
const AR_AGING_PATH = '/reports/ar-aging'
const GOVERNMENT_RECEIVABLES_PATH = '/reports/government-receivables'
const CHECK_REGISTER_PATH = '/reports/check-register'
const REMITTANCE_DUE_PATH = '/reports/remittance-due'
const MISSING_REQUIREMENTS_PATH = '/reports/missing-requirements'

export async function fetchTrialBalance(trialBalanceParams) {
  const response = await http.get(TRIAL_BALANCE_PATH, { params: trialBalanceParams })
  return response.data
}

export async function fetchIncomeStatement(incomeStatementParams) {
  const response = await http.get(INCOME_STATEMENT_PATH, { params: incomeStatementParams })
  return response.data
}

export async function fetchBalanceSheet(balanceSheetParams) {
  const response = await http.get(BALANCE_SHEET_PATH, { params: balanceSheetParams })
  return response.data
}

export async function fetchArAging(arAgingParams) {
  const response = await http.get(AR_AGING_PATH, { params: arAgingParams })
  return response.data
}

export async function fetchGovernmentReceivables(governmentReceivablesParams) {
  const response = await http.get(GOVERNMENT_RECEIVABLES_PATH, { params: governmentReceivablesParams })
  return response.data
}

export async function fetchCheckRegister(checkRegisterParams) {
  const response = await http.get(CHECK_REGISTER_PATH, { params: checkRegisterParams })
  return response.data
}

export async function fetchMissingRequirements(missingRequirementsParams) {
  const response = await http.get(MISSING_REQUIREMENTS_PATH, { params: missingRequirementsParams })
  return response.data
}

export async function fetchRemittanceDue(remittanceParams) {
  const response = await http.get(REMITTANCE_DUE_PATH, { params: remittanceParams })
  return response.data
}
