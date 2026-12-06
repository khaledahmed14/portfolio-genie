/** Color helpers for the Primary / Secondary theme picker. */

export const HEX_RE = /^#[0-9a-f]{6}$/i;

export const DEFAULT_PRIMARY = "#F59E0B";
export const DEFAULT_SECONDARY = "#0EA5E9";

export interface ColorPreset {
  name: string;
  primary: string;
  secondary: string;
}

export const COLOR_PRESETS: ColorPreset[] = [
  { name: "Amber & Sky", primary: "#F59E0B", secondary: "#0EA5E9" },
  { name: "Indigo & Pink", primary: "#6366F1", secondary: "#EC4899" },
  { name: "Emerald & Teal", primary: "#10B981", secondary: "#0D9488" },
  { name: "Rose & Orange", primary: "#F43F5E", secondary: "#F97316" },
  { name: "Violet & Cyan", primary: "#8B5CF6", secondary: "#06B6D4" },
  { name: "Slate & Lime", primary: "#475569", secondary: "#84CC16" },
];

/** Accepts "#abc", "abc", "#AABBCC", "aabbcc". Returns "#AABBCC" or null. */
export function normalizeHex(input: string): string | null {
  let v = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(v)) v = v.split("").map((c) => c + c).join("");
  return /^[0-9a-f]{6}$/i.test(v) ? `#${v.toUpperCase()}` : null;
}

const channel = (v: number): number => {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

const contrast = (a: number, b: number): number =>
  (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/** Black or white, whichever is easier to read on top of `hex`. Same rule as the backend. */
export function readableOn(hex: string): string {
  const l = luminance(hex);
  return contrast(l, 1) >= contrast(l, 0) ? "#ffffff" : "#0b0b0b";
}

/** Mix `hex` towards white by `amount` (0..1): used for hover shades. */
export function lighten(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number): number => Math.round(c + (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function toRgba(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}
