// Lightweight input validation helpers.

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function required(value: string | null | undefined, label: string): string | null {
  if (!value || !value.trim()) return `${label} is required.`;
  return null;
}

export function optionalEmail(value: string | null | undefined): string | null {
  if (!value || !value.trim()) return null;
  return isValidEmail(value) ? null : 'Please enter a valid email address.';
}

export function parseAmount(value: string): number | null {
  const n = Number(String(value).replace(/[^0-9.\-]/g, ''));
  return Number.isFinite(n) ? n : null;
}

export function isValidDate(value: string | null | undefined): boolean {
  if (!value) return true;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export function randomSlug(): string {
  return Math.random().toString(36).slice(2, 8);
}
