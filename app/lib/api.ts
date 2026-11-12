export type ApiResult<T = any> = {
  ok: boolean;
  data: T | null;
  error?: string;
};

/**
 * POST JSON and never throw. Handles empty / non-JSON bodies and network
 * failures, so callers only have to check `ok` and show `error`.
 */
export async function postJson<T = any>(url: string, body: unknown): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    let data: T | null = null;
    if (text) {
      try {
        data = JSON.parse(text) as T;
      } catch {
        /* non-JSON body: leave data as null */
      }
    }

    if (!res.ok) {
      return {
        ok: false,
        data,
        error: (data as any)?.error ?? `Request failed (${res.status}).`,
      };
    }
    return { ok: true, data };
  } catch (err) {
    console.error(err);
    return { ok: false, data: null, error: "Could not reach the server. Please try again." };
  }
}
