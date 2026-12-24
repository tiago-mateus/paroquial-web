import { freemiumEnabled, launchMode } from "../launchMode";

export type ApiError = {
  code: string;
  message: string;
  fields?: Record<string, string[]>;
};

const apiUrl = freemiumEnabled || launchMode ? "" : (import.meta.env.VITE_API_URL ?? "http://localhost:8080");

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw (await response.json()) as ApiError;
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  return (text ? JSON.parse(text) : null) as T;
}

export async function apiDownload(path: string, filename: string) {
  const response = await fetch(`${apiUrl}${path}`, { credentials: "include" });
  if (!response.ok) throw new Error("Falha ao baixar documento.");
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
