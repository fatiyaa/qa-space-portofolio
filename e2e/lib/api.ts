import type { APIRequestContext } from "@playwright/test";
import { API_URL } from "./env";
import { fixtures } from "./fixtures";

type Query = Record<string, string | number | undefined>;

export class ApiClient {
  private readonly headers: Record<string, string>;

  constructor(
    private readonly request: APIRequestContext,
    token: string,
  ) {
    this.headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  }

  get(path: string, query?: Query) {
    return this.request.get(`${API_URL}${path}`, {
      headers: this.headers,
      params: query,
    });
  }

  post(path: string, data?: unknown) {
    return this.request.post(`${API_URL}${path}`, {
      headers: this.headers,
      data,
    });
  }

  put(path: string, data?: unknown) {
    return this.request.put(`${API_URL}${path}`, {
      headers: this.headers,
      data,
    });
  }

  delete(path: string) {
    return this.request.delete(`${API_URL}${path}`, {
      headers: this.headers,
    });
  }
}

export function api(request: APIRequestContext): ApiClient {
  return new ApiClient(request, fixtures().token);
}
