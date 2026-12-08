export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error?: string }

export async function api<T>(fetchFn: typeof fetch, path: string, init: RequestInit = {}, token?: string | null): Promise<ApiResult<T>> {
  const headers = new Headers(init.headers)
  if (token) headers.set('authorization', `Bearer ${token}`)
  if (init.body) headers.set('content-type', 'application/json')
  try {
    const r = await fetchFn(path, { ...init, headers })
    const data = (await r.json().catch(() => null)) as { error?: string } | null
    return r.ok ? { ok: true, data: data as T } : { ok: false, status: r.status, error: data?.error }
  } catch {
    return { ok: false, status: 0 }
  }
}
