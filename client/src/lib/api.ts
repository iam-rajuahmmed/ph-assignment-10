import { authClient } from "./auth-client";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

let cachedToken: { value: string; fetchedAt: number } | null = null;

export function clearCachedToken() {
  cachedToken = null;
}

export async function getAuthToken(forceRefresh = false): Promise<string | null> {
  if (!forceRefresh && cachedToken && Date.now() - cachedToken.fetchedAt < 4 * 60 * 1000) {
    return cachedToken.value;
  }

  try {
    const res = await authClient.token();
    const token = res?.data?.token || null;
    if (token) {
      cachedToken = { value: token, fetchedAt: Date.now() };
    } else {
      cachedToken = null;
    }
    return token;
  } catch {
    cachedToken = null;
    return null;
  }
}

export class ApiError extends Error {
  status: number;
  errors?: Array<{ path: string; message: string }>;

  constructor(
    message: string,
    status = 500,
    errors?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

interface FetchOptions extends RequestInit {
  requireAuth?: boolean;
}

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<T> {
  const { requireAuth = true, headers, ...rest } = options;

  const finalHeaders: Record<string, string> = {
    ...(headers as Record<string, string>),
  };

  if (!(rest.body instanceof FormData) && !finalHeaders["Content-Type"]) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (requireAuth) {
    const token = await getAuthToken();
    if (!token) {
      throw new ApiError("Authentication required. Please log in.", 401);
    }
    finalHeaders["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...rest,
    headers: finalHeaders,
  });

  // If JWT expired/rejected once, refresh token and retry once
  if (res.status === 401 && requireAuth) {
    const freshToken = await getAuthToken(true);
    if (freshToken) {
      finalHeaders["Authorization"] = `Bearer ${freshToken}`;
      const retryRes = await fetch(`${API_BASE}${endpoint}`, {
        ...rest,
        headers: finalHeaders,
      });
      const retryJson = await retryRes.json().catch(() => ({}));
      if (!retryRes.ok) {
        throw new ApiError(
          retryJson.message || "Request failed",
          retryRes.status,
          retryJson.errors
        );
      }
      return retryJson.data as T;
    }
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      json.message || `Request failed (${res.status})`,
      res.status,
      json.errors
    );
  }

  return json.data as T;
}

export async function apiFetchFull<T = unknown>(
  endpoint: string,
  options: FetchOptions = {}
): Promise<{ success: boolean; message?: string; data: T; deactivated?: boolean }> {
  const { requireAuth = true, headers, ...rest } = options;

  const finalHeaders: Record<string, string> = {
    ...(headers as Record<string, string>),
  };

  if (!(rest.body instanceof FormData) && !finalHeaders["Content-Type"]) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (requireAuth) {
    const token = await getAuthToken();
    if (!token) {
      throw new ApiError("Authentication required. Please log in.", 401);
    }
    finalHeaders["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...rest,
    headers: finalHeaders,
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      json.message || `Request failed (${res.status})`,
      res.status,
      json.errors
    );
  }

  return json;
}

export async function uploadImageFile(
  file: File,
  folder = "ecopulse"
): Promise<{ url: string; provider: string }> {
  const validTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
  if (!validTypes.includes(file.type)) {
    throw new ApiError("Only JPEG, PNG, WEBP, or GIF images are allowed.", 400);
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new ApiError("Image file size must be 5MB or less.", 400);
  }

  const formData = new FormData();
  formData.append("image", file);
  formData.append("folder", folder);

  return apiFetch<{ url: string; provider: string }>("/upload", {
    method: "POST",
    body: formData,
    requireAuth: true,
  });
}
