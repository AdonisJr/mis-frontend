import { NO_ERROR_KEYS, parseJsonErrorBody, routeValidationError } from '@/utils/disbursementErrorRouting.js'

// mirrors http.js; utils import no service
const HTTP_UNAUTHORIZED = 401
const HTTP_FORBIDDEN = 403
const HTTP_NOT_FOUND = 404

// a failed download carries its JSON error as a Blob, so the text is read before it is routed like any other 422
async function readErrorBody(error) {
  const errorData = error.response?.data
  if (errorData instanceof Blob) return parseJsonErrorBody(await errorData.text())
  return errorData !== null && typeof errorData === 'object' ? errorData : null
}

export async function readDownloadErrorOutcome(error, fallbackMessage) {
  const status = error.response?.status
  // http.js already toasted these (and ended the session on 401)
  if (status === HTTP_UNAUTHORIZED || status === HTTP_FORBIDDEN) return null
  const errorBody = await readErrorBody(error)
  const routedError = routeValidationError({ response: { status, data: errorBody ?? undefined } }, NO_ERROR_KEYS)
  return {
    message: routedError.message || errorBody?.message || fallbackMessage,
    shouldReload: routedError.shouldReload || status === HTTP_NOT_FOUND,
  }
}
