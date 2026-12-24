import http from '@/services/http.js'

const TRIAL_BALANCE_PATH = '/reports/trial-balance'
const INCOME_STATEMENT_PATH = '/reports/income-statement'
const BALANCE_SHEET_PATH = '/reports/balance-sheet'
const AR_AGING_PATH = '/reports/ar-aging'
const GOVERNMENT_RECEIVABLES_PATH = '/reports/government-receivables'
const CHECK_REGISTER_PATH = '/reports/check-register'
const REMITTANCE_DUE_PATH = '/reports/remittance-due'
const MISSING_REQUIREMENTS_PATH = '/reports/missing-requirements'
const SSS_CONTRIBUTION_LIST_PATH = '/reports/sss-contribution-list'
const PHILHEALTH_REMITTANCE_PATH = '/reports/philhealth-remittance'
const PAGIBIG_CONTRIBUTIONS_PATH = '/reports/pagibig-contributions'
const LOAN_REMITTANCE_PATH = '/reports/loan-remittance'
const BIR_1601C_PATH = '/reports/bir-1601c'
const BIR_2316_PATH = '/reports/bir-2316'
const ALPHALIST_PATH = '/reports/alphalist'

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

export async function fetchSssContributionList(sssParams) {
  const response = await http.get(SSS_CONTRIBUTION_LIST_PATH, { params: sssParams })
  return response.data
}

export async function fetchPhilhealthRemittance(philhealthParams) {
  const response = await http.get(PHILHEALTH_REMITTANCE_PATH, { params: philhealthParams })
  return response.data
}

export async function fetchPagibigContributions(pagibigParams) {
  const response = await http.get(PAGIBIG_CONTRIBUTIONS_PATH, { params: pagibigParams })
  return response.data
}

export async function fetchLoanRemittance(loanParams) {
  const response = await http.get(LOAN_REMITTANCE_PATH, { params: loanParams })
  return response.data
}

export async function fetchBir1601c(bir1601cParams) {
  const response = await http.get(BIR_1601C_PATH, { params: bir1601cParams })
  return response.data
}

export async function fetchBir2316(bir2316Params) {
  const response = await http.get(BIR_2316_PATH, { params: bir2316Params })
  return response.data
}

export async function fetchAlphalist(alphalistParams) {
  const response = await http.get(ALPHALIST_PATH, { params: alphalistParams })
  return response.data
}
