import { blankForm, cancellationDate, currencies, parseExchangeRate, rateKey, toForm, validateForm } from './model';
import type { FormData, Subscription } from './model';
import { addDays } from './dates';
import { maxRecords } from './storage';
import type { Settings } from './storage';

export const maxFileBytes = 32 * 1024 * 1024;
export const maxFileLabel = '32 MB';

export async function readImportFile(file: File) {
  if (file.size > maxFileBytes) throw new Error(`Choose a file no larger than ${maxFileLabel}.`);
  return file.text();
}

export const columns = [
  'name', 'category', 'amount', 'currency', 'cycle', 'customDays', 'startDate',
  'nextCharge', 'trialEnd', 'bufferDays', 'reminder', 'notes', 'cancelUrl', 'status',
  'lastUsed', 'archived', 'id',
] as const;
export type Column = typeof columns[number];
export const requiredColumns: Column[] = ['name', 'category', 'amount', 'currency', 'cycle', 'startDate', 'nextCharge'];

type CsvRow = { number: number; values: string[]; error?: string };

export function parseCsv(input: string) {
  const rows: CsvRow[] = [];
  const source = input.replace(/^\uFEFF/, '');
  let row = 1;
  let line = 1;
  let values: string[] = [];
  let value = '';
  let state: 'plain' | 'quoted' | 'closed' = 'plain';
  let error: string | undefined;
  function finishRow() {
    values.push(value);
    if (error || values.some(cell => cell.trim())) rows.push({ number: row, values, error });
    if (rows.length > maxRecords + 1) throw new Error(`Import at most ${maxRecords} rows per file.`);
    values = [];
    value = '';
    state = 'plain';
    error = undefined;
  }
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '\r' || char === '\n') {
      const isCrLf = char === '\r' && source[i + 1] === '\n';
      if (isCrLf) i++;
      line++;
      if (state === 'quoted') value += isCrLf ? '\r\n' : char;
      else {
        finishRow();
        row = line;
      }
    } else if (state === 'quoted') {
      if (char !== '"') value += char;
      else if (source[i + 1] === '"') {
        value += '"';
        i++;
      } else state = 'closed';
    } else if (char === ',') {
      values.push(value);
      value = '';
      state = 'plain';
      if (values.length > 100) throw new Error(`Row ${row} exceeds the 100-column limit.`);
    } else if (state === 'closed') {
      error = 'Unexpected text after a closing quote.';
    } else if (char === '"') {
      if (value) error = 'Unexpected quote in an unquoted field.';
      else state = 'quoted';
    } else value += char;
  }
  if (state === 'quoted') error = 'Quoted field is missing its closing quote.';
  if (values.length || value || error || state !== 'plain') finishRow();
  const header = rows.shift();
  if (!header || header.error) throw new Error('The CSV needs a valid header row.');
  return { headers: header.values.map(cell => cell.trim()), rows };
}

export type Mapping = Partial<Record<Column, number>>;
type ParsedCsv = ReturnType<typeof parseCsv>;

function normalized(value: string) {
  return value.toLowerCase().replace(/[\s_-]/g, '');
}

export function autoMap(headers: string[]): Mapping {
  return Object.fromEntries(columns.flatMap(column => {
    const index = headers.findIndex(header => normalized(header) === normalized(column));
    return index < 0 ? [] : [[column, index]];
  }));
}

function spreadsheetEscape(value: string) {
  return /^['\t\r\n]|^[\s\p{Cf}]*[=+\-@]/u.test(value) ? "'" + value : value;
}

export function csvText(items: Subscription[]) {
  const encode = (value: string) => '"' + spreadsheetEscape(value).replaceAll('"', '""') + '"';
  return [['renewalRadarCSVv1', ...columns].join(','), ...items.map(item => {
    const form = toForm(item);
    return ['1', ...columns.map(column => encode(String(form[column])))].join(',');
  })].join('\r\n') + '\r\n';
}

export function validateCsv(csv: ParsedCsv, map: Mapping, existing: Subscription[] = []) {
  const items: Subscription[] = [];
  const errors: { row: number; reason: string }[] = [];
  const ids = new Set(existing.map(item => item.id));
  const missing = requiredColumns.filter(column => map[column] === undefined);
  if (missing.length) return { items, errors, mappingError: 'Map all required fields: ' + missing.join(', ') + '.' };
  const usedColumns = Object.values(map);
  if (new Set(usedColumns).size !== usedColumns.length) return { items, errors, mappingError: 'Use a different CSV column for each field.' };
  for (const { number, values, error } of csv.rows) {
    if (error || values.length !== csv.headers.length) {
      errors.push({ row: number, reason: error ?? `Expected ${csv.headers.length} columns, found ${values.length}.` });
      continue;
    }
    const form = blankForm();
    const native = csv.headers[0] === 'renewalRadarCSVv1' && values[0] === '1';
    const reasons: string[] = [];
    for (const column of columns) {
      const index = map[column];
      if (index === undefined) continue;
      let value = values[index] ?? '';
      if (native && value.startsWith("'")) value = value.slice(1);
      if (column === 'archived' || column === 'reminder') {
        if (/^(?:true|1|yes)$/i.test(value)) form[column] = true;
        else if (/^(?:false|0|no)$/i.test(value)) form[column] = false;
        else if (value) reasons.push(`${column}: Use true or false.`);
      } else if (column === 'cycle' || column === 'status') {
        if (value) Object.assign(form, { [column]: value.trim().toLowerCase() });
      } else if (value || !['id', 'bufferDays', 'customDays'].includes(column)) {
        form[column] = column === 'currency' ? value.trim().toUpperCase() : value;
      }
    }
    const { item, errors: fieldErrors } = validateForm(form);
    reasons.push(...Object.entries(fieldErrors).map(([field, message]) => `${field}: ${message}`));
    if (item && ids.has(item.id)) reasons.push('This record ID already exists.');
    if (existing.length + items.length >= maxRecords) reasons.push('The local record limit has been reached.');
    if (!item || reasons.length) errors.push({ row: number, reason: reasons.join(' ') });
    else {
      items.push(item);
      ids.add(item.id);
    }
  }
  return { items, errors, mappingError: '' };
}

export function backupText(items: Subscription[], settings: Settings) {
  return JSON.stringify({ format: 'renewal-radar', version: 1, settings, items }, null, 2) + '\n';
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function hasKeys(value: Record<string, unknown>, keys: readonly string[]) {
  return Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
}

function backupSettings(value: unknown): Settings | null {
  if (!object(value) || typeof value.dismissedOnboarding !== 'boolean') return null;
  if (Object.keys(value).some(key => !['dismissedOnboarding', 'dashboardCurrency', 'exchangeRates'].includes(key))) return null;
  const settings: Settings = { dismissedOnboarding: value.dismissedOnboarding };
  if (Object.hasOwn(value, 'dashboardCurrency')) {
    const currency = value.dashboardCurrency;
    if (typeof currency !== 'string' || (currency && !currencies.includes(currency))) return null;
    settings.dashboardCurrency = currency;
  }
  if (Object.hasOwn(value, 'exchangeRates')) {
    if (!object(value.exchangeRates)) return null;
    const rates: Record<string, string> = {};
    for (const [key, rate] of Object.entries(value.exchangeRates)) {
      const [from, to] = key.split(':');
      if (key !== rateKey(from, to) || from === to || !currencies.includes(from) || !currencies.includes(to)
        || typeof rate !== 'string' || !parseExchangeRate(rate)) return null;
      rates[key] = rate;
    }
    settings.exchangeRates = rates;
  }
  return settings;
}

const recordKeys = [...columns.filter(column => column !== 'amount'), 'amountMinor'];
const numericKeys = ['amountMinor', 'customDays', 'bufferDays'];
const booleanKeys = ['archived', 'reminder'];

export function parseBackup(text: string): { items: Subscription[]; settings: Settings } {
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (!object(data) || !hasKeys(data, ['format', 'version', 'settings', 'items'])
      || data.format !== 'renewal-radar' || data.version !== 1 || !Array.isArray(data.items)) {
    throw new Error('Use a supported RenewalRadar JSON backup.');
  }
  const settings = backupSettings(data.settings);
  if (!settings) throw new Error('The backup contains unsupported settings.');
  if (data.items.length > maxRecords) throw new Error(`The backup exceeds ${maxRecords} records.`);
  const ids = new Set<string>();
  const items = data.items.map((value: unknown, index) => {
    const error = new Error(`Backup record ${index + 1} is invalid or has a duplicate ID.`);
    if (!object(value) || !hasKeys(value, recordKeys)) throw error;
    for (const key of recordKeys) {
      const type = numericKeys.includes(key) ? 'number' : booleanKeys.includes(key) ? 'boolean' : 'string';
      if (typeof value[key] !== type || (type === 'number' && !Number.isSafeInteger(value[key]))) throw error;
    }
    const record = value as unknown as Subscription;
    if (!/^[A-Z]{3}$/.test(record.currency)) throw error;
    const form: FormData = toForm(record);
    const { item } = validateForm(form);
    if (!item || ids.has(item.id) || recordKeys.some(key => value[key] !== item[key as keyof Subscription])) throw error;
    ids.add(item.id);
    return item;
  });
  return { items, settings };
}

function icsEscape(text: string) {
  return text.replaceAll('\\', '\\\\').replace(/\r\n|\r|\n/g, '\\n').replaceAll(',', '\\,').replaceAll(';', '\\;');
}

function foldLine(line: string) {
  const utf8 = new TextEncoder();
  let bytes = 0;
  let folded = '';
  for (const character of line) {
    const size = utf8.encode(character).length;
    if (bytes + size > 75) {
      folded += '\r\n ';
      bytes = 1;
    }
    folded += character;
    bytes += size;
  }
  return folded;
}

export function calendarText(items: Subscription[], today: string, now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const events = items.flatMap(item => {
    const deadline = cancellationDate(item, today);
    if (!deadline) return [];
    const date = deadline.replaceAll('-', '');
    return [
      'BEGIN:VEVENT', `UID:${item.id}-${date}@renewal-radar.local`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${date}`, `DTEND;VALUE=DATE:${addDays(deadline, 1).replaceAll('-', '')}`,
      `SUMMARY:${icsEscape('Cancel by: ' + item.name)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY',
      'TRIGGER:-P1D', 'DESCRIPTION:Cancellation deadline tomorrow', 'END:VALARM', 'END:VEVENT',
    ];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//RenewalRadar//Cancel-by Reminders//EN',
    'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].map(foldLine).join('\r\n') + '\r\n';
}
