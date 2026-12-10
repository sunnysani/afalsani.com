/** A failure with an HTTP status and a short machine-readable code, shown to the caller as JSON. */
export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

export const badRequest = (message: string) => new ApiError(400, 'invalid_request', message)
export const notFound = (message = 'No task with that id.') => new ApiError(404, 'not_found', message)
