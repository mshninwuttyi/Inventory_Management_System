// Base URL of the .NET API. Empty in development: Vite proxies /api to the API.
// In production set VITE_API_URL, e.g. https://ims-api.azurewebsites.net
const BASE_URL = import.meta.env.VITE_API_URL ?? ""

/** ASP.NET Core ProblemDetails (error responses from the API). */
type ProblemDetails = {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
}

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  let message = `Request failed (${res.status}).`
  try {
    const problem = (await res.json()) as ProblemDetails
    if (problem.errors) {
      message = Object.values(problem.errors).flat().join(" ")
    } else {
      message = problem.detail ?? problem.title ?? message
    }
  } catch {
    // Body was not JSON; keep the generic message.
  }
  return new ApiError(res.status, message)
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  })

  if (!res.ok) throw await toApiError(res)

  // 204 No Content (update, delete)
  if (res.status === 204) return undefined as T

  return (await res.json()) as T
}
