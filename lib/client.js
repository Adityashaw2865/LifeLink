'use client';
// Tiny fetch wrapper: returns `data` (and `meta`) or throws an Error with the API's message.
export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method, headers: body ? { 'Content-Type': 'application/json' } : undefined, body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    const d = json.error?.details;
    const first = d && Object.values(d).flat()[0];
    const err = new Error(first ? `${json.error.message}: ${first}` : json.error?.message || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return { data: json.data, meta: json.meta };
}
