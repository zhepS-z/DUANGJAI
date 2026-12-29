import { BROWSER_ONLY } from './hosting.ts';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
  /** No usable answer from the server, as opposed to a refusal. */
  get offline() { return this.status === 0 || this.status >= 500; }
}

export async function api<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown): Promise<T> {
  if (BROWSER_ONLY) return (await import('./browserApi.ts')).browserApi(method, path, body) as T;
  let response: Response;
  try {
    response = await fetch(`/api${path}`, { method, signal: AbortSignal.timeout(20_000), ...(body !== undefined && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }) });
  } catch {
    throw new ApiError(0, 'offline');
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null) as (T & { error?: string }) | null;
  if (!response.ok) throw new ApiError(response.status, data?.error ?? 'server-error');
  // A static host answering with index.html is not our API
  if (data === null) throw new ApiError(0, 'offline');
  return data;
}

export const errorText = (error: unknown) => {
  if (!(error instanceof ApiError)) return 'เกิดข้อผิดพลาด ลองอีกครั้ง';
  if (error.code === 'feature-locked') return 'ส่วนนี้ยังไม่เปิดให้ใช้ รอติดตามได้เลย';
  if (error.status === 404) return 'ไม่พบข้อมูลนี้ อาจถูกลบไปแล้ว';
  if (error.code === 'storage-full') return 'พื้นที่เก็บข้อมูลของเบราว์เซอร์เต็ม ลบคำอ่านเก่าบางส่วนแล้วลองใหม่';
  if (error.status === 429) return 'ส่งคำขอถี่เกินไป รอสักครู่แล้วลองใหม่';
  if (error.status === 400) return 'ข้อมูลไม่ถูกต้อง ตรวจวันเกิดและเวลาเกิดอีกครั้ง';
  return 'ติดต่อเซิร์ฟเวอร์ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่';
};
