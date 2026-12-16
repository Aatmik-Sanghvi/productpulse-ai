export interface ParsedField {
  label: string;
  value: string;
}

const EMPTY_VALUES = new Set(["null", "n/a", "na", "none", "-", "undefined", ""]);

export function formatFieldLabel(rawKey: string): string {
  const cleaned = rawKey.replace(/[_-]+/g, " ").trim();
  if (!cleaned) return rawKey;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}

/**
 * Parses pipe-delimited survey feedback (`key: value | key: value ...`) into
 * readable label/value pairs while hiding empty / NULL fields.
 * Returns null for normal free-text quotes.
 */
export function parseStructuredFeedback(text: string): ParsedField[] | null {
  if (!text || !text.includes("|") || !text.includes(":")) return null;
  const pairs: ParsedField[] = [];

  for (const segment of text.split("|")) {
    const colonIdx = segment.indexOf(":");
    if (colonIdx === -1) continue;
    const key = segment.slice(0, colonIdx).trim();
    const val = segment.slice(colonIdx + 1).trim();
    if (!key || EMPTY_VALUES.has(val.toLowerCase())) continue;
    pairs.push({ label: formatFieldLabel(key), value: val });
  }

  return pairs.length >= 2 ? pairs : null;
}
