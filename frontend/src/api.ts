import type { ApiResponse } from './types'

export async function unwrap<T>(res: Response): Promise<T> {
  const body = (await res.json()) as ApiResponse<T>
  return body.data
}

export async function errorMessage(
  res: Response,
  fallback: string,
): Promise<string> {
  const body = (await res
    .json()
    .catch(() => null)) as ApiResponse<unknown> | null
  if (typeof body?.data === 'string' && body.data) return body.data
  if (body?.status?.message) return body.status.message
  return fallback
}
