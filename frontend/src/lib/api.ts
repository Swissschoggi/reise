const BASE = import.meta.env.VITE_API_URL ?? "/api";

class ApiClient {
  private base: string;

  constructor(base: string) {
    this.base = base;
  }

  private url(path: string): string {
    return `${this.base}${path.startsWith("/") ? "" : "/"}${path}`;
  }

  async get(path: string, init?: RequestInit): Promise<Response> {
    return fetch(this.url(path), init);
  }

  async post<T>(path: string, body: T, init?: RequestInit): Promise<Response> {
    return fetch(this.url(path), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      ...init,
    });
  }

  async patch<T>(path: string, body: T, init?: RequestInit): Promise<Response> {
    return fetch(this.url(path), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      ...init,
    });
  }

  async delete(path: string, init?: RequestInit): Promise<Response> {
    return fetch(this.url(path), { method: "DELETE", ...init });
  }
}

export const api = new ApiClient(BASE);
