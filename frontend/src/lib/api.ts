const BASE = import.meta.env.VITE_API_URL ?? "/api";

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

  async post<T>(path: string, body: T, token?: string | null, init?: RequestInit): Promise<Response> {
    return fetch(this.url(path), {
      method: "POST",
      headers: { "Content-Type": "application/json", ...this.headers(token) },
      body: JSON.stringify(body),
      ...init,
    });
  }

  async patch<T>(path: string, body: T, token?: string | null, init?: RequestInit): Promise<Response> {
    return fetch(this.url(path), {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...this.headers(token) },
      body: JSON.stringify(body),
      ...init,
    });
  }

  async delete(path: string, token?: string | null, init?: RequestInit): Promise<Response> {
    return fetch(this.url(path), { method: "DELETE", headers: this.headers(token), ...init });
  }
}

export const api = new ApiClient(BASE);
