const raw = import.meta.env.VITE_API_URL as string | undefined;

/** Backend base URL, e.g. http://localhost:5000/api/v1 (set VITE_API_URL to change it). */
export const API_URL: string = (raw && raw.trim()
  ? raw.trim()
  : "http://localhost:5000/api/v1"
).replace(/\/+$/, "");
