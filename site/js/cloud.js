// طلبات الخادم (Supabase) بلا مكتبة. إذا كان config.js فارغًا فلا يُرسل أي طلب.
import { CLOUD } from '../config.js';
export const on = !!(CLOUD.url && CLOUD.key);
export async function call(method, path, body, token, extra = {}) {
  const r = await fetch(CLOUD.url.replace(/\/$/, '') + path, { method, headers: { apikey: CLOUD.key, ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}), ...extra }, body: body && JSON.stringify(body), keepalive: !!body && JSON.stringify(body).length < 60000 });
  const text = await r.text(); let data = null; try { data = text ? JSON.parse(text) : null; } catch { }
  if (!r.ok) throw Object.assign(Error(data?.msg || data?.message || data?.error_description || String(r.status)), { status: r.status, code: data?.error_code || data?.code || data?.error });
  return data;
}
