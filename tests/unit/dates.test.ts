import { expect, test } from 'vitest';
import { addDays, daysBetween, nextOccurrence, occurrence, todayISO, validDate } from '../../src/core/dates';
import type { Cycle } from '../../src/core/dates';
import { cancellationDate, chargeDate } from '../../src/core/model';
import { subscription } from './fixtures';

const occurrences: [string, Cycle, number, number, string][] = [
  ['2025-01-31', 'monthly', 1, 1, '2025-02-28'],
  ['2025-01-31', 'monthly', 2, 1, '2025-03-31'],
  ['2024-01-31', 'monthly', 1, 1, '2024-02-29'],
  ['2024-01-31', 'monthly', 2, 1, '2024-03-31'],
  ['2025-03-31', 'monthly', 1, 1, '2025-04-30'],
  ['2025-03-31', 'monthly', 2, 1, '2025-05-31'],
  ['2025-08-31', 'monthly', 1, 1, '2025-09-30'],
  ['2025-08-31', 'monthly', 2, 1, '2025-10-31'],
  ['2025-11-30', 'monthly', 3, 1, '2026-02-28'],
  ['2025-11-30', 'monthly', 4, 1, '2026-03-30'],
  ['2025-12-31', 'monthly', 1, 1, '2026-01-31'],
  ['2025-01-31', 'quarterly', 1, 1, '2025-04-30'],
  ['2025-01-31', 'quarterly', 2, 1, '2025-07-31'],
  ['2023-11-30', 'quarterly', 1, 1, '2024-02-29'],
  ['2023-11-30', 'quarterly', 2, 1, '2024-05-30'],
  ['2024-02-29', 'annual', 1, 1, '2025-02-28'],
  ['2024-02-29', 'annual', 4, 1, '2028-02-29'],
  ['2096-02-29', 'annual', 4, 1, '2100-02-28'],
  ['1996-02-29', 'annual', 4, 1, '2000-02-29'],
  ['2026-03-05', 'weekly', 1, 1, '2026-03-12'],
  ['2026-10-29', 'weekly', 1, 1, '2026-11-05'],
  ['2024-02-26', 'weekly', 1, 1, '2024-03-04'],
  ['2025-12-28', 'weekly', 2, 1, '2026-01-11'],
  ['2024-02-25', 'custom', 1, 5, '2024-03-01'],
  ['2025-02-25', 'custom', 2, 5, '2025-03-07'],
  ['2026-03-07', 'custom', 1, 2, '2026-03-09'],
  ['2026-10-31', 'custom', 1, 2, '2026-11-02'],
  ['2025-12-30', 'custom', 3, 12, '2026-02-04'],
  ['2024-02-29', 'monthly', 0, 1, '2024-02-29'],
  ['2025-05-15', 'annual', 2, 1, '2027-05-15'],
];
test.each(occurrences)('%s %s occurrence %i with %i custom days → %s', (anchor, cycle, count, interval, expected) => {
  expect(occurrence(anchor, cycle, count, interval)).toBe(expected);
});

const future: [string, Cycle, string, number, string][] = [
  ['2026-01-31', 'monthly', '2026-02-27', 1, '2026-02-28'],
  ['2026-01-31', 'monthly', '2026-02-28', 1, '2026-02-28'],
  ['2026-01-31', 'monthly', '2026-03-01', 1, '2026-03-31'],
  ['2026-01-31', 'monthly', '2026-03-31', 1, '2026-03-31'],
  ['2026-01-31', 'monthly', '2026-04-01', 1, '2026-04-30'],
  ['2026-01-31', 'quarterly', '2026-04-30', 1, '2026-04-30'],
  ['2026-01-31', 'quarterly', '2026-05-01', 1, '2026-07-31'],
  ['2024-02-29', 'annual', '2028-02-28', 1, '2028-02-29'],
  ['2024-02-29', 'annual', '2028-03-01', 1, '2029-02-28'],
  ['2026-03-05', 'weekly', '2026-03-12', 1, '2026-03-12'],
  ['2026-03-05', 'weekly', '2026-03-13', 1, '2026-03-19'],
  ['2026-01-01', 'custom', '2026-01-28', 10, '2026-01-31'],
  ['2026-01-01', 'custom', '2025-12-31', 10, '2026-01-01'],
];
test.each(future)('%s %s next on %s (%i days) → %s', (anchor, cycle, today, interval, expected) => {
  expect(nextOccurrence(anchor, cycle, today, interval)).toBe(expected);
});

test.each([
  ['2026-01-01', -2, '2025-12-30'], ['2024-03-01', -1, '2024-02-29'],
  ['2025-03-01', -1, '2025-02-28'], ['2026-11-01', -2, '2026-10-30'],
  ['2026-03-08', 1, '2026-03-09'], ['2026-12-31', 1, '2027-01-01'],
  ['2026-01-01', 0, '2026-01-01'], ['2026-01-01', -365, '2025-01-01'],
])('shifts %s by %i calendar days → %s and computes the same difference', (anchor, offset, expected) => {
  expect(addDays(anchor, offset)).toBe(expected);
  expect(daysBetween(anchor, expected)).toBe(offset);
});

test.each([
  ['2024-02-29', true], ['2025-02-29', false], ['2026-04-31', false], ['2026-4-01', false],
  ['2026-13-01', false], ['2026-00-31', false], ['2026-01-01Z', false], ['2026-01-00', false],
  ['2100-02-29', false], ['2000-02-29', true],
])('validates %s → %s', (iso, valid) => expect(validDate(iso)).toBe(valid));

test('today uses the device calendar date', () => expect(todayISO(new Date(2026, 2, 8, 23, 30))).toBe('2026-03-08'));

test.each([
  { status: 'active', nextCharge: '2026-01-01', reminder: true, expected: '2025-12-30' },
  { status: 'active', nextCharge: '2026-01-01', reminder: false, expected: null },
  { status: 'trial', nextCharge: '2026-02-01', trialEnd: '2026-01-01', reminder: false, expected: '2025-12-30' },
  { status: 'paused', nextCharge: '2026-01-01', expected: null },
  { status: 'cancelled', nextCharge: '2026-01-01', expected: null },
  { status: 'active', nextCharge: '2026-01-01', archived: true, expected: null },
] as const)('calculates the cancellation date for $status, reminder $reminder and archive $archived', ({ expected, ...record }) => {
  expect(cancellationDate(subscription(record), '2026-01-01')).toBe(expected);
});

test('an expired trial retains its missed deadline without inventing new payments', () => {
  const item = subscription({ status: 'trial', trialEnd: '2026-01-01', nextCharge: '2026-01-01' });
  expect(chargeDate(item, '2026-01-03')).toBeNull();
  expect(cancellationDate(item, '2026-01-03')).toBe('2025-12-30');
});
