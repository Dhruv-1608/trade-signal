/** Escapes a single CSV field. */
function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return '';
  const s = String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

/**
 * Builds a CSV string from a list of records using the given column order.
 * Returns `''` when there are no rows.
 */
export function toCsv<T extends Record<string, unknown>>(rows: T[], columns: string[]): string {
  if (rows.length === 0) return '';
  const header = columns.join(',');
  const body = rows
    .map((row) => columns.map((col) => escapeCsv(row[col])).join(','))
    .join('\n');
  return `${header}\n${body}`;
}

/** Triggers a browser download of a CSV string. */
export function downloadCsv(filename: string, csv: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Copies text to the clipboard, returning whether it succeeded. */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fall through
  }
  return false;
}
