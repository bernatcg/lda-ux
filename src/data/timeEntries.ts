import dayjs, { type Dayjs } from 'dayjs';

export const STORAGE_KEY = 'time-tracker:v1';
export const DAILY_LIMIT = '24';
export const DAILY_REFERENCE = '8.4';

export interface Project {
  id: string;
  name: string;
  customer: string;
  active: boolean;
}

export const projects: Project[] = [
  { id: 'alpha', name: 'Alpha – Intranet Relaunch', customer: 'Contoso AG', active: true },
  { id: 'beta', name: 'Beta – CRM Integration', customer: 'Fabrikam Ltd', active: true },
  { id: 'gamma', name: 'Gamma – Cloud Migration', customer: 'Northwind', active: true },
  { id: 'delta', name: 'Delta – Data Platform', customer: 'Tailwind Traders', active: true },
  { id: 'training', name: 'Internal – Training', customer: 'isolutions', active: true },
  { id: 'administration', name: 'Internal – Administration', customer: 'isolutions', active: true },
  { id: 'omega', name: 'Omega – Legacy Support', customer: 'Adventure Works', active: false },
];

export const activities = [
  'Development',
  'Meeting',
  'Consulting',
  'Requirements Engineering',
  'Testing',
  'Project Management',
  'Travel',
] as const;

export type Activity = (typeof activities)[number];

export interface TimeEntry {
  id: string;
  date: string;
  projectId: string;
  activity: Activity;
  hours: string;
  comment: string;
}

export interface EntryDraft {
  date: string;
  projectId: string;
  activity: Activity | '';
  hours: string;
  comment: string;
}

interface Decimal {
  coefficient: bigint;
  scale: number;
}

const DECIMAL_PATTERN = /^(\d*)(?:\.(\d*))?$/;

function parseDecimal(value: string): Decimal | null {
  const match = DECIMAL_PATTERN.exec(value.trim());
  if (!match || (!match[1] && !match[2])) {
    return null;
  }
  const fraction = match[2] ?? '';
  return {
    coefficient: BigInt(`${match[1] || '0'}${fraction}`),
    scale: fraction.length,
  };
}

function alignDecimals(left: Decimal, right: Decimal): [bigint, bigint, number] {
  const scale = Math.max(left.scale, right.scale);
  const leftValue = left.coefficient * 10n ** BigInt(scale - left.scale);
  const rightValue = right.coefficient * 10n ** BigInt(scale - right.scale);
  return [leftValue, rightValue, scale];
}

function decimalToString(value: Decimal): string {
  const digits = value.coefficient.toString().padStart(value.scale + 1, '0');
  if (value.scale === 0) {
    return digits;
  }
  const whole = digits.slice(0, -value.scale);
  const fraction = digits.slice(-value.scale).replace(/0+$/, '');
  return fraction ? `${whole}.${fraction}` : whole;
}

export function sumHours(values: string[]): string {
  let total: Decimal = { coefficient: 0n, scale: 0 };
  for (const value of values) {
    const decimal = parseDecimal(value);
    if (!decimal) {
      throw new Error('Stored hours must be valid decimal numbers.');
    }
    const [left, right, scale] = alignDecimals(total, decimal);
    total = { coefficient: left + right, scale };
  }
  return decimalToString(total);
}

export function normalizeHours(value: string): string {
  const decimal = parseDecimal(value);
  if (!decimal) {
    throw new Error('Hours must be valid decimal numbers.');
  }
  return decimalToString(decimal);
}

export function compareHours(left: string, right: string): number {
  const leftDecimal = parseDecimal(left);
  const rightDecimal = parseDecimal(right);
  if (!leftDecimal || !rightDecimal) {
    throw new Error('Hours must be valid decimal numbers.');
  }
  const [leftValue, rightValue] = alignDecimals(leftDecimal, rightDecimal);
  return leftValue === rightValue ? 0 : leftValue < rightValue ? -1 : 1;
}

export function subtractHours(left: string, right: string): string {
  const leftDecimal = parseDecimal(left);
  const rightDecimal = parseDecimal(right);
  if (!leftDecimal || !rightDecimal) {
    throw new Error('Hours must be valid decimal numbers.');
  }
  const [leftValue, rightValue, scale] = alignDecimals(leftDecimal, rightDecimal);
  if (leftValue < rightValue) {
    throw new Error('Hours subtraction cannot produce a negative value.');
  }
  return decimalToString({ coefficient: leftValue - rightValue, scale });
}

export function parseLocalDate(value: string): Dayjs | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }
  const parsed = dayjs(value);
  return parsed.isValid() && parsed.format('YYYY-MM-DD') === value ? parsed : null;
}

export function formatLocalDate(date: Dayjs): string {
  return date.format('YYYY-MM-DD');
}

export function getMonday(date: Dayjs): Dayjs {
  return date.startOf('day').subtract((date.day() + 6) % 7, 'day');
}

function buildEntry(
  date: Dayjs,
  projectId: string,
  hours: string,
  activity: Activity,
  id: string,
): TimeEntry {
  return {
    id,
    date: formatLocalDate(date),
    projectId,
    hours,
    activity,
    comment: '',
  };
}

export function createSeedEntries(today: Dayjs): TimeEntry[] {
  const monday = getMonday(today);
  const result: TimeEntry[] = [];
  const splitSets = [
    [['alpha', '4.2'], ['beta', '4.2']],
    [['gamma', '2.8'], ['delta', '2.8'], ['training', '2.8']],
    [['administration', '4.2'], ['alpha', '4.2']],
    [['beta', '2.8'], ['gamma', '2.8'], ['delta', '2.8']],
    [['training', '4.2'], ['administration', '4.2']],
  ] as const;
  const seededActivities: Activity[] = [
    'Development',
    'Meeting',
    'Consulting',
    'Requirements Engineering',
    'Testing',
    'Project Management',
    'Travel',
  ];

  for (let week = 3; week >= 1; week -= 1) {
    for (let weekday = 0; weekday < 5; weekday += 1) {
      const date = monday.subtract(week, 'week').add(weekday, 'day');
      const split = splitSets[(week + weekday) % splitSets.length];
      split.forEach(([projectId, hours], index) => {
        result.push(
          buildEntry(
            date,
            projectId,
            hours,
            seededActivities[(week + weekday + index) % seededActivities.length],
            `seed-${week}-${weekday}-${index}`,
          ),
        );
      });
    }
  }

  result.push(buildEntry(monday, 'alpha', '8.4', 'Development', 'seed-current-mon'));
  result.push(buildEntry(monday.add(1, 'day'), 'beta', '4', 'Meeting', 'seed-current-tue-work'));
  result.push(buildEntry(monday.add(1, 'day'), 'omega', '6', 'Consulting', 'seed-current-tue-error'));
  return result;
}

function isEntry(value: unknown): value is TimeEntry {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.id === 'string' &&
    entry.id.length > 0 &&
    typeof entry.date === 'string' &&
    parseLocalDate(entry.date) !== null &&
    typeof entry.projectId === 'string' &&
    projects.some((project) => project.id === entry.projectId) &&
    typeof entry.activity === 'string' &&
    activities.includes(entry.activity as Activity) &&
    typeof entry.hours === 'string' &&
    Number.isFinite(Number(entry.hours)) &&
    parseDecimal(entry.hours) !== null &&
    Number(entry.hours) > 0 &&
    typeof entry.comment === 'string'
  );
}

export function validateStoredEntries(value: unknown): TimeEntry[] {
  if (!Array.isArray(value) || !value.every(isEntry)) {
    throw new Error('Saved time entries are invalid and could not be loaded.');
  }
  const ids = new Set<string>();
  const dailyHours = new Map<string, string[]>();
  for (const entry of value) {
    if (ids.has(entry.id)) {
      throw new Error('Saved time entries contain duplicate identifiers.');
    }
    ids.add(entry.id);
    const hoursForDate = dailyHours.get(entry.date) ?? [];
    hoursForDate.push(entry.hours);
    dailyHours.set(entry.date, hoursForDate);
  }
  for (const hours of dailyHours.values()) {
    if (compareHours(sumHours(hours), DAILY_LIMIT) > 0) {
      throw new Error('Saved time entries exceed the 24 h daily maximum.');
    }
  }
  return value;
}

export function loadEntries(): TimeEntry[] {
  const saved = window.localStorage.getItem(STORAGE_KEY);
  if (saved !== null) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(saved);
    } catch {
      throw new Error('Saved time entries could not be read. Retry after checking browser storage.');
    }
    return validateStoredEntries(parsed);
  }

  const seed = createSeedEntries(dayjs());
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
  return seed;
}

export function persistEntries(entries: TimeEntry[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function validateDraft(
  draft: EntryDraft,
  entries: TimeEntry[],
  editingId?: string,
): Partial<Record<keyof EntryDraft, string>> {
  const errors: Partial<Record<keyof EntryDraft, string>> = {};
  const parsedDate = parseLocalDate(draft.date);
  if (!parsedDate) {
    errors.date = 'Enter a valid date.';
  }
  if (!projects.some((project) => project.id === draft.projectId)) {
    errors.projectId = 'Choose a project.';
  } else if (
    !projects.find((project) => project.id === draft.projectId)?.active &&
    entries.find((entry) => entry.id === editingId)?.projectId !== draft.projectId
  ) {
    errors.projectId = 'Choose an active project.';
  }
  if (!activities.includes(draft.activity as Activity)) {
    errors.activity = 'Choose an activity.';
  }

  const hoursDecimal = parseDecimal(draft.hours);
  if (!hoursDecimal || !Number.isFinite(Number(draft.hours)) || Number(draft.hours) <= 0) {
    errors.hours = 'Enter a number greater than 0.';
  }
  if (parsedDate && hoursDecimal) {
    const existing = entries.filter(
      (entry) => entry.date === draft.date && entry.id !== editingId,
    );
    const loggedHours = sumHours(existing.map((entry) => entry.hours));
    const allowed = subtractHours(DAILY_LIMIT, loggedHours);
    const total = sumHours([...existing.map((entry) => entry.hours), draft.hours]);
    if (compareHours(total, DAILY_LIMIT) > 0) {
      errors.hours = `This date has ${allowed} h remaining (24 h maximum).`;
    }
  }
  return errors;
}

export function formatHours(value: string | number): string {
  const numeric = typeof value === 'number' ? value : Number(value);
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(numeric);
}

export function getDailyShortfall(date: Dayjs, total: string): string {
  const isWeekday = date.day() !== 0 && date.day() !== 6;
  return isWeekday && compareHours(total, DAILY_REFERENCE) < 0
    ? subtractHours(DAILY_REFERENCE, total)
    : '0';
}

function latestBefore(entries: TimeEntry[], date: string): TimeEntry | undefined {
  return entries
    .filter((entry) => entry.date < date)
    .reduce<TimeEntry | undefined>(
      (latest, entry) => (!latest || entry.date >= latest.date ? entry : latest),
      undefined,
    );
}

/** Activity carried over from the project's latest earlier entry, else the latest earlier entry overall. */
export function getCarriedActivity(entries: TimeEntry[], date: string, projectId: string): Activity | '' {
  return (
    latestBefore(entries.filter((entry) => entry.projectId === projectId), date)?.activity
    ?? latestBefore(entries, date)?.activity
    ?? ''
  );
}

/** Most recently used active project before (or on) the given date. */
export function getLastActiveProjectId(entries: TimeEntry[], date: string): string {
  const active = new Set(projects.filter((project) => project.active).map((project) => project.id));
  return latestBefore(entries.filter((entry) => active.has(entry.projectId)), `${date}~`)?.projectId ?? '';
}

export function isProjectActive(projectId: string): boolean {
  return projects.some((project) => project.id === projectId && project.active);
}

export function projectLabel(projectId: string): string {
  const project = projects.find((item) => item.id === projectId);
  return project ? `${project.name} (${project.customer})` : 'Unknown project';
}
