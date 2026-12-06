export const GITHUB_URL_REGEX =
  /^https?:\/\/(www\.)?github\.com\/[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(\/[\w.-]+)?\/?$/i;

export const isValidGithubUrl = (url: string): boolean =>
  GITHUB_URL_REGEX.test(url.trim());

export const clamp = (n: number, min: number, max: number): number =>
  Math.min(Math.max(n, min), max);

export const formatStars = (n: number): string =>
  n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${n}`;

/* Same rules as the backend Joi schemas (backend/validators/authValidator.js). */
export const NAME_MIN = 3;
export const NAME_MAX = 60;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 30;
export const PASSCODE_LENGTH = 6;

export function validateName(name: string): string | null {
  const length = name.trim().length;
  if (length < NAME_MIN) return `Name must be at least ${NAME_MIN} characters long.`;
  if (length > NAME_MAX) return `Name must not exceed ${NAME_MAX} characters.`;
  return null;
}

export function validateNewPassword(password: string): string | null {
  if (password.length < PASSWORD_MIN)
    return `Password must be at least ${PASSWORD_MIN} characters long.`;
  if (password.length > PASSWORD_MAX)
    return `Password must not exceed ${PASSWORD_MAX} characters.`;
  return null;
}

export const isValidPasscode = (code: string): boolean =>
  new RegExp(`^\\d{${PASSCODE_LENGTH}}$`).test(code.trim());
