/**
 * Reads a useful error message returned by a Supabase Edge Function.
 * If the response does not contain a recognised message, the original message is used.
 */
export async function getFunctionErrorMessage(error: { message: string; context?: unknown }) {
  const response = error.context

  if (!(response instanceof Response)) {
    return error.message
  }

  try {
    // Clone the response so reading its body does not consume the original response.
    const responseCopy = response.clone()
    const responseBody = await responseCopy.json() as {
      error?: unknown
      message?: unknown
    }

    if (typeof responseBody.error === 'string') {
      return responseBody.error
    }

    if (typeof responseBody.message === 'string') {
      return responseBody.message
    }

    return error.message
  } catch {
    return error.message
  }
}
