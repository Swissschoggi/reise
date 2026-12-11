const BASE = import.meta.env.VITE_API_URL ?? "/api";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler;
}

class ApiClient {
  private base: string;

  constructor(base: string) {
    this.base = base;
  }

  private headers(token?: string | null): Record<string, string> {
    const h: Record<string, string> = {};
    if (token) h["Authorization"] = `Bearer ${token}`;
    return h;
  }

  private url(path: string): string {
    return `${this.base}${path.startsWith("/") ? "" : "/"}${path}`;
  }

  async get(path: string, token?: string | null, init?: RequestInit): Promise<Response> {
    return fetch(this.url(path), { headers: this.headers(token), ...init });
  }

  async getJson<T = any>(path: string, token?: string | null, init?: RequestInit): Promise<T> {
    const res = await this.get(path, token, init);
    return this.parse<T>(res);
  }

  async post<T>(path: string, body: T, token?: string | null, init?: RequestInit): Promise<Response> {
    const isForm = body instanceof FormData;
    return fetch(this.url(path), {
      method: "POST",
      headers: isForm ? this.headers(token) : { "Content-Type": "application/json", ...this.headers(token) },
      body: isForm ? (body as unknown as FormData) : JSON.stringify(body),
      ...init,
    });
  }

  async postJson<T = any, B = unknown>(path: string, body: B, token?: string | null, init?: RequestInit): Promise<T> {
    const res = await this.post(path, body, token, init);
    return this.parse<T>(res);
  }

  async patch<T>(path: string, body: T, token?: string | null, init?: RequestInit): Promise<Response> {
    const isForm = body instanceof FormData;
    return fetch(this.url(path), {
      method: "PATCH",
      headers: isForm ? this.headers(token) : { "Content-Type": "application/json", ...this.headers(token) },
      body: isForm ? (body as unknown as FormData) : JSON.stringify(body),
      ...init,
    });
  }

  async patchJson<T = any, B = unknown>(path: string, body: B, token?: string | null, init?: RequestInit): Promise<T> {
    const res = await this.patch(path, body, token, init);
    return this.parse<T>(res);
  }

  async delete(path: string, token?: string | null, init?: RequestInit): Promise<Response> {
    return fetch(this.url(path), { method: "DELETE", headers: this.headers(token), ...init });
  }

  private async parse<T>(res: Response): Promise<T> {
    if (res.status === 401) {
      unauthorizedHandler?.();
    }
    if (!res.ok) {
      let detail = res.statusText || `Request failed (${res.status})`;
      try {
        const body = await res.clone().json();
        if (body && typeof body.detail === "string") detail = body.detail;
      } catch {
        // ignore non-JSON error bodies
      }
      throw new ApiError(res.status, detail);
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }
}

export const api = new ApiClient(BASE);
