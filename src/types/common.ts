export type Theme = "light" | "dark";
export type ThemeMode = Theme;

/** Shape of every backend response: { status: "success" | "fail" | "error", message, data? } */
export interface ApiResponse<T> {
  status: "success" | "fail" | "error";
  message: string;
  data?: T;
}

export interface NavItem {
  label: string;
  path: string;
  icon?: string;
}