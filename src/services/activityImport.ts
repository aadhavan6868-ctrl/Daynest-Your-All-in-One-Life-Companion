export interface ActivityMetric {
  date: string; // YYYY-MM-DD
  steps: number;
  calories: number;
  activeMinutes: number;
  distanceMeters: number;
  source: 'google-fit-csv' | 'manual';
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeDateKey(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 10);
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function clampNum(raw: string | undefined, max: number): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^0-9.\-]/g, '');
  const val = parseFloat(cleaned);
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(max, Math.round(val));
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const lower = headers.map((h) => h.toLowerCase().trim());
  for (const cand of candidates) {
    const exact = lower.findIndex((h) => h === cand);
    if (exact !== -1) return exact;
  }
  for (const cand of candidates) {
    const partial = lower.findIndex((h) => h.includes(cand));
    if (partial !== -1) return partial;
  }
  return -1;
}

/**
 * Parses Google Fit / Google Takeout "Daily activity metrics.csv" or any
 * compatible steps/activity CSV into sanitized daily ActivityMetric records.
 */
export function parseGoogleFitCsv(csvText: string): ActivityMetric[] {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((l) => l.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('CSV file must include a header row and at least one day of data.');
  }

  const headers = splitCsvLine(lines[0]);
  const dateIdx = findColumnIndex(headers, ['date', 'day', 'start time']);
  const stepsIdx = findColumnIndex(headers, ['step count', 'steps']);
  const calIdx = findColumnIndex(headers, ['calories (kcal)', 'calories', 'kcal', 'energy']);
  const activeIdx = findColumnIndex(headers, [
    'move minutes count',
    'active minutes',
    'move minutes',
    'heart minutes',
    'minutes',
  ]);
  const distIdx = findColumnIndex(headers, ['distance (m)', 'distance']);

  if (dateIdx === -1) {
    throw new Error('Could not find a Date column in the CSV.');
  }
  if (stepsIdx === -1 && calIdx === -1 && activeIdx === -1 && distIdx === -1) {
    throw new Error('Could not find any activity columns (steps, calories, active minutes, or distance).');
  }

  const byDate = new Map<string, ActivityMetric>();

  for (let i = 1; i < lines.length; i += 1) {
    const cols = splitCsvLine(lines[i]);
    const dateKey = normalizeDateKey(cols[dateIdx] ?? '');
    if (!dateKey) continue;

    const steps = stepsIdx !== -1 ? clampNum(cols[stepsIdx], 250000) : 0;
    const calories = calIdx !== -1 ? clampNum(cols[calIdx], 50000) : 0;
    const activeMinutes = activeIdx !== -1 ? clampNum(cols[activeIdx], 1440) : 0;
    const distanceMeters = distIdx !== -1 ? clampNum(cols[distIdx], 500000) : 0;

    if (steps === 0 && calories === 0 && activeMinutes === 0 && distanceMeters === 0) {
      continue;
    }

    const existing = byDate.get(dateKey);
    if (existing) {
      byDate.set(dateKey, {
        date: dateKey,
        steps: Math.min(250000, existing.steps + steps),
        calories: Math.min(50000, existing.calories + calories),
        activeMinutes: Math.min(1440, existing.activeMinutes + activeMinutes),
        distanceMeters: Math.min(500000, existing.distanceMeters + distanceMeters),
        source: 'google-fit-csv',
      });
    } else {
      byDate.set(dateKey, {
        date: dateKey,
        steps,
        calories,
        activeMinutes,
        distanceMeters,
        source: 'google-fit-csv',
      });
    }
  }

  const result = Array.from(byDate.values()).sort((a, b) => b.date.localeCompare(a.date));
  if (result.length === 0) {
    throw new Error('No valid activity rows were found in the CSV.');
  }
  return result;
}
