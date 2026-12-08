type FunctionError = {
  message: string
  context?: unknown
}

type FunctionErrorResponse = {
  error?: unknown
  message?: unknown
}

export async function getFunctionErrorMessage(
  error: FunctionError,
): Promise<string> {
  // Supabase may include an HTTP response with more detailed error information.
  if (error.context instanceof Response) {
    try {
      // Clone the response so reading its body does not consume the original.
      const response = error.context.clone()
      const responseBody = await response.json() as FunctionErrorResponse

      // Prefer the server-provided error message when it is available.
      if (typeof responseBody.error === 'string') {
        return responseBody.error
      }

      // Some functions return their message using the "message" property.
      if (typeof responseBody.message === 'string') {
        return responseBody.message
      }
    } catch {
      // If the response body cannot be read, use the original error message.
      return error.message
    }
  }

  // Fall back to the original Supabase error message.
  return error.message
}
