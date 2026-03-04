export class ApiError extends Error {
  status: number;
  detail?: unknown;

  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

const baseUrl = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

const buildHeaders = (token?: string) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

const handleResponse = async <T>(response: Response): Promise<T> => {
  const isJson = response.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const detail = body?.detail ?? response.statusText;
    throw new ApiError(detail || 'Request failed', response.status, detail);
  }

  return body as T;
};

export const getJson = async <T>(path: string, token?: string): Promise<T> => {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'GET',
    headers: buildHeaders(token),
  });

  return handleResponse<T>(response);
};

export const postJson = async <T, B = unknown>(
  path: string,
  body: B,
  token?: string
): Promise<T> => {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: buildHeaders(token),
    body: JSON.stringify(body),
  });

  return handleResponse<T>(response);
};

export const patchJson = async <T, B = unknown>(
  path: string,
  body: B,
  token?: string
): Promise<T> => {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'PATCH',
    headers: buildHeaders(token),
    body: JSON.stringify(body),
  });

  return handleResponse<T>(response);
};

export const putJson = async <T, B = unknown>(
  path: string,
  body: B,
  token?: string
): Promise<T> => {
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'PUT',
    headers: buildHeaders(token),
    body: JSON.stringify(body),
  });

  return handleResponse<T>(response);
};
