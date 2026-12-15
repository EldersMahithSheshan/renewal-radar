import 'fake-indexeddb/auto';
import { expect, test } from 'vitest';
import { defaultSettings, deleteItem, openDatabase, readDatabase, replaceDatabase, saveItems, saveSettings } from '../../src/core/storage';
import { autoMap, backupText, calendarText, csvText, maxFileBytes, parseBackup, parseCsv, readImportFile, validateCsv } from '../../src/core/transfer';
import { csvTwenty, referenceDate, subscription } from './fixtures';

test('20-row CSV fixture imports 15 rows and reports the exact five invalid physical line numbers', () => {
  const csv = parseCsv(csvTwenty);
  const result = validateCsv(csv, autoMap(csv.headers));
  expect(result.items).toHaveLength(15);
  expect(result.errors.map(error => error.row)).toEqual([3, 6, 10, 16, 20]);
  expect(result.errors.every(error => error.reason.length > 0)).toBe(true);
});

test('handles quoted commas, escaped quotes, multiline content, BOM and hand-mapped headers', () => {
  const csv = parseCsv('\uFEFFService,Category,Cost,Currency,Cycle,Start,Charge,Notes\r\n"Demo, ""Example""",Media,3.20,USD,monthly,2026-01-01,2026-04-15,"First\r\nSecond"\r\nBroken');
  const result = validateCsv(csv, { ...autoMap(csv.headers), name: 0, amount: 2, startDate: 5, nextCharge: 6 });
  expect(result.items[0]).toMatchObject({ name: 'Demo, "Example"', notes: 'First\r\nSecond', amountMinor: 320 });
  expect(result.errors[0].row).toBe(4);
});

test('protects spreadsheet cells and round-trips the escaped original record', () => {
  const item = subscription({ name: '=1+1', category: "'Example", notes: '↔\n+value' });
  const record = csvText([item]);
  expect(record).toContain('"\'=1+1"');
  expect(record).toContain('"\'\'Example"');
  const csv = parseCsv(record);
  expect(validateCsv(csv, autoMap(csv.headers)).items).toEqual([item]);
});

test('reports ambiguous mappings, duplicate IDs, and bad closing quotes', () => {
  const item = subscription();
  const csv = parseCsv(csvText([item]));
  expect(validateCsv(csv, autoMap(csv.headers), [item]).errors[0].reason).toMatch(/already exists/);
  expect(validateCsv(csv, { ...autoMap(csv.headers), category: 1 }).mappingError).toMatch(/different/);
  expect(parseCsv('a,b\r\n"x"oops,y\r\n"unfinished').rows.map(row => row.error)).toEqual([
    'Unexpected text after a closing quote.', 'Quoted field is missing its closing quote.',
  ]);
});

test('rejects oversized import files before reading them', async () => {
  const file = { size: maxFileBytes + 1, text: () => { throw new Error('Must not read'); } } as unknown as File;
  await expect(readImportFile(file)).rejects.toThrow('32 MB');
});

test('strict JSON schema rejects wrong versions, mixed types, duplicate IDs and unknown data', () => {
  const item = subscription();
  const source = { format: 'renewal-radar', version: 1, settings: defaultSettings, items: [item] };
  for (const bad of [
    { ...source, version: 2 }, { ...source, extra: true }, { ...source, items: [item, item] },
    { ...source, items: [{ ...item, amountMinor: '1200' }] }, { ...source, items: [{ ...item, extra: true }] },
    { ...source, items: [{ ...item, cancelUrl: 'javascript:alert(1)' }] }, { ...source, settings: { dismissedOnboarding: 0 } },
    { ...source, settings: { ...defaultSettings, dashboardCurrency: 'ABC' } },
    { ...source, settings: { ...defaultSettings, exchangeRates: { 'USD:LKR': '0' } } },
    { ...source, settings: { ...defaultSettings, exchangeRates: { 'USD:ZZZ': '300' } } },
  ]) expect(() => parseBackup(JSON.stringify(bad))).toThrow();
});

test('IndexedDB integration: write, edit, reopen, export, wipe, restore, and delete', async () => {
  const name = crypto.randomUUID();
  let db = await openDatabase(name);
  const items = [subscription({ name: 'Edited', archived: true }), subscription({ currency: 'EUR' })];
  await saveItems(db, [{ ...items[0], name: 'Original', archived: false }, items[1]], true);
  await saveItems(db, [items[0]]);
  await saveSettings(db, { dismissedOnboarding: true });
  expect(parseBackup(backupText(items, { dismissedOnboarding: true })).settings).toEqual({ dismissedOnboarding: true });
  await saveSettings(db, { dashboardCurrency: 'LKR', exchangeRates: { 'USD:LKR': '300.25' } });
  db.close();
  db = await openDatabase(name);
  const before = await readDatabase(db);
  expect(before.settings).toEqual({ dismissedOnboarding: true, dashboardCurrency: 'LKR', exchangeRates: { 'USD:LKR': '300.25' } });
  const backup = backupText(before.items, before.settings);
  await replaceDatabase(db, [], defaultSettings);
  expect(await readDatabase(db)).toEqual({ items: [], settings: defaultSettings });
  const restored = parseBackup(backup);
  await replaceDatabase(db, restored.items, restored.settings);
  expect(await readDatabase(db)).toEqual(before);
  await deleteItem(db, items[0].id);
  expect((await readDatabase(db)).items).toEqual([items[1]]);
  db.close();
});

test('failed insert and replacement are atomic', async () => {
  const db = await openDatabase(crypto.randomUUID());
  const item = subscription();
  await saveItems(db, [item]);
  await expect(saveItems(db, [subscription(), item], true)).rejects.toThrow();
  const duplicate = subscription();
  await expect(replaceDatabase(db, [duplicate, duplicate], defaultSettings)).rejects.toThrow();
  expect((await readDatabase(db)).items).toEqual([item]);
  db.close();
});

test('calendar has all-day dates, unique UIDs, UTC stamp, UTF-8 folding, safe escaping and alarms', () => {
  const first = subscription({ id: 'one', name: '例'.repeat(30) + ',;\\', nextCharge: '2026-04-16' });
  const second = subscription({ id: 'two', name: 'Other', nextCharge: '2026-04-16' });
  const text = calendarText([first, second, subscription({ archived: true })], referenceDate, new Date('2026-04-10T08:20:00Z'));
  expect(text).toMatch(/^BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:/);
  expect(text).toContain('UID:one-20260414@renewal-radar.local');
  expect(text).toContain('UID:two-20260414@renewal-radar.local');
  expect(text).toContain('DTSTART;VALUE=DATE:20260414\r\nDTEND;VALUE=DATE:20260415');
  expect(text).toContain('DTSTAMP:20260410T082000Z');
  expect(text.match(/ACTION:DISPLAY\r\nTRIGGER:-P1D/g)).toHaveLength(2);
  expect(text.replaceAll('\r\n ', '')).toContain('SUMMARY:Cancel by: ' + '例'.repeat(30) + '\\,\\;\\\\');
  expect(text.split('\r\n').every(line => Buffer.byteLength(line) <= 75)).toBe(true);
  expect(text).toMatch(/END:VCALENDAR\r\n$/);
});
