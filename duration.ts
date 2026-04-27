const UNIT_MS: Record<string, number> = {
  s: 1000,
  m: 60 * 1000,
  h: 60 * 60 * 1000,
  d: 24 * 60 * 60 * 1000,
  w: 7 * 24 * 60 * 60 * 1000,
};

export interface ParsedDuration {
  ms: number | null;
  permanent: boolean;
}

export function parseDuration(input: string): ParsedDuration | null {
  const trimmed = input.trim().toLowerCase();
  if (!trimmed) return null;
  if (trimmed === "permanent" || trimmed === "perm" || trimmed === "forever") {
    return { ms: null, permanent: true };
  }
  const regex = /(\d+)\s*([smhdw])/g;
  let total = 0;
  let matched = false;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(trimmed)) !== null) {
    matched = true;
    total += parseInt(match[1]!, 10) * (UNIT_MS[match[2]!] ?? 0);
  }
  if (!matched || total <= 0) return null;
  return { ms: total, permanent: false };
}

export function formatExpiry(iso: string | null | undefined): string {
  if (!iso) return "never";
  const ts = Math.floor(new Date(iso).getTime() / 1000);
  return `<t:${ts}:F> (<t:${ts}:R>)`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function expiryFromDuration(parsed: ParsedDuration): string | null {
  if (parsed.permanent || parsed.ms === null) return null;
  return new Date(Date.now() + parsed.ms).toISOString();
}

/** Return today's date as MM/DD/YYYY (matches the existing sheet format). */
export function todayMDY(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${mm}/${dd}/${d.getFullYear()}`;
}
