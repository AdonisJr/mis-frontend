import { describe, it, expect } from 'vitest'
import {
  NO_ERROR_KEYS,
  PAYEE_ERROR_KEYS,
  RELEASE_ERROR_KEYS,
  VOID_ERROR_KEYS,
  VOUCHER_FORM_ERROR_KEYS,
  parseJsonErrorBody,
  routeValidationError,
} from '@/utils/disbursementErrorRouting.js'

function buildUnprocessable(errors, message = 'The given data was invalid.') {
  return { response: { status: 422, data: { message, errors } } }
}

const STATUS_ERROR = { status: ['The voucher is not approved.'] }

describe('release modal', () => {
  it('puts renderable keys on the fields and routes a status key to a toast and reload', () => {
    expect(routeValidationError(buildUnprocessable({ check_number: ['Required.'] }), RELEASE_ERROR_KEYS)).toEqual({
      fieldErrors: { check_number: ['Required.'] },
      message: '',
      shouldReload: false,
    })
    expect(routeValidationError(buildUnprocessable(STATUS_ERROR), RELEASE_ERROR_KEYS)).toEqual({
      fieldErrors: {},
      message: 'The voucher is not approved.',
      shouldReload: true,
    })
    expect(routeValidationError(buildUnprocessable({ source_account_id: ['Inactive.'] }), RELEASE_ERROR_KEYS).shouldReload).toBe(true)
  })
})

describe('void modal', () => {
  it('shows void_reason on the field and reloads on a foreign key', () => {
    expect(routeValidationError(buildUnprocessable({ void_reason: ['Required.'] }), VOID_ERROR_KEYS).fieldErrors).toEqual({
      void_reason: ['Required.'],
    })
    const routed = routeValidationError(buildUnprocessable(STATUS_ERROR), VOID_ERROR_KEYS)
    expect(routed).toMatchObject({ message: 'The voucher is not approved.', shouldReload: true })
  })
})

describe('voucher form and payee modal', () => {
  it('keeps header and line keys on the fields, and reloads on a status key', () => {
    const lineErrors = { 'lines.2.amount': ['Too big.'], payee_id: ['Inactive.'], lines: ['Too many.'] }
    expect(routeValidationError(buildUnprocessable(lineErrors), VOUCHER_FORM_ERROR_KEYS)).toEqual({
      fieldErrors: lineErrors,
      message: '',
      shouldReload: false,
    })
    expect(routeValidationError(buildUnprocessable(STATUS_ERROR), VOUCHER_FORM_ERROR_KEYS)).toMatchObject({ shouldReload: true })
    expect(routeValidationError(buildUnprocessable({ email: ['Bad.'] }), PAYEE_ERROR_KEYS).fieldErrors).toEqual({ email: ['Bad.'] })
  })
})

describe('detail actions (approve, cancel)', () => {
  it('toasts the first message and reloads for any 422, falling back to the response message', () => {
    expect(routeValidationError(buildUnprocessable(STATUS_ERROR), NO_ERROR_KEYS)).toEqual({
      fieldErrors: {},
      message: 'The voucher is not approved.',
      shouldReload: true,
    })
    expect(routeValidationError({ response: { status: 422, data: { message: 'Preparer cannot approve.' } } }, NO_ERROR_KEYS)).toEqual({
      fieldErrors: {},
      message: 'Preparer cannot approve.',
      shouldReload: true,
    })
  })

  it('leaves other statuses to the caller', () => {
    expect(routeValidationError({ response: { status: 500 } }, NO_ERROR_KEYS)).toEqual({ fieldErrors: {}, message: '', shouldReload: false })
    expect(routeValidationError(new Error('network'), NO_ERROR_KEYS).shouldReload).toBe(false)
  })
})

describe('parseJsonErrorBody', () => {
  it('returns the parsed object of a JSON error body (C4)', () => {
    expect(parseJsonErrorBody('{"message":"No account number.","errors":{"run":["x"]}}')).toEqual({
      message: 'No account number.',
      errors: { run: ['x'] },
    })
  })

  it('returns null for invalid JSON, an array and a missing body', () => {
    expect(parseJsonErrorBody('<html>')).toBeNull()
    expect(parseJsonErrorBody('[1]')).toBeNull()
    expect(parseJsonErrorBody(undefined)).toBeNull()
  })
})
