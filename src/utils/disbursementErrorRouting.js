export const HTTP_UNPROCESSABLE_ENTITY = 422

// keys a surface can render next to a field; a trailing * matches every key with that prefix
export const RELEASE_ERROR_KEYS = Object.freeze(['release_date', 'check_number', 'check_date', 'bank_reference'])
export const VOID_ERROR_KEYS = Object.freeze(['void_reason'])
export const PAYEE_ERROR_KEYS = Object.freeze([
  'name',
  'tin',
  'address',
  'contact_no',
  'email',
  'default_expense_account_id',
])
export const VOUCHER_FORM_ERROR_KEYS = Object.freeze([
  'payee_id',
  'voucher_date',
  'particulars',
  'reference_no',
  'payment_method',
  'source_account_id',
  'withholding_tax_amount',
  'atc_code',
  'lines',
  'lines.*',
])
export const NO_ERROR_KEYS = Object.freeze([])

const PREFIX_WILDCARD = '*'

function isRenderableKey(errorKey, renderableKeys) {
  return renderableKeys.some((renderableKey) => {
    if (!renderableKey.endsWith(PREFIX_WILDCARD)) return renderableKey === errorKey
    return errorKey.startsWith(renderableKey.slice(0, -PREFIX_WILDCARD.length))
  })
}

function readFirstMessage(errorMessages) {
  const firstMessage = Array.isArray(errorMessages) ? errorMessages[0] : undefined
  return typeof firstMessage === 'string' ? firstMessage : ''
}

function isErrorsObject(serverErrors) {
  return serverErrors !== null && typeof serverErrors === 'object' && !Array.isArray(serverErrors)
}

// A 422 whose keys the surface cannot render (status, approver, a missing errors object) is a state
// problem: the caller toasts `message` and reloads the voucher instead of leaving the user guessing.
export function routeValidationError(error, renderableKeys) {
  const responseData = error?.response?.data
  if (error?.response?.status !== HTTP_UNPROCESSABLE_ENTITY) return { fieldErrors: {}, message: '', shouldReload: false }
  const serverErrors = isErrorsObject(responseData?.errors) ? responseData.errors : {}
  const fieldErrors = {}
  const foreignMessages = []
  for (const [errorKey, errorMessages] of Object.entries(serverErrors)) {
    if (isRenderableKey(errorKey, renderableKeys)) fieldErrors[errorKey] = errorMessages
    else foreignMessages.push(readFirstMessage(errorMessages))
  }
  const hasFieldErrors = Object.keys(fieldErrors).length > 0
  if (foreignMessages.length === 0 && hasFieldErrors) return { fieldErrors, message: '', shouldReload: false }
  const message = foreignMessages.find((foreignMessage) => foreignMessage !== '') ?? responseData?.message ?? ''
  return { fieldErrors, message, shouldReload: true }
}

// a failed Blob download carries its JSON error as text, so the caller reads the Blob and parses it here
export function parseJsonErrorBody(bodyText) {
  try {
    const parsedBody = JSON.parse(bodyText)
    return isErrorsObject(parsedBody) ? parsedBody : null
  } catch {
    return null
  }
}
