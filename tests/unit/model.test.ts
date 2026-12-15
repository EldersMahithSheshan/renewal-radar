import { expect, test } from 'vitest';
import { alertsFor, convertedCharge, convertedTotals, currencyTotals, formatAmount, duplicateCategories, isUnused, safeCancelUrl, toForm, upcomingCharges, validateForm } from '../../src/core/model';
import { referenceDate, subscription } from './fixtures';

test('totals match hand-calculated amounts separately for USD, EUR, and JPY', () => {
  const items = [
    subscription({ amount: '12' }), subscription({ amount: '48', cycle: 'annual' }),
    subscription({ amount: '3', cycle: 'weekly' }), subscription({ amount: '40', cycle: 'quarterly', currency: 'EUR' }),
    subscription({ amount: '100', cycle: 'custom', customDays: '10', currency: 'JPY' }),
    subscription({ status: 'paused' }), subscription({ status: 'cancelled' }),
    subscription({ archived: true }), subscription({ status: 'trial', trialEnd: '2026-04-11' }),
  ];
  expect(currencyTotals(items)).toEqual([
    { currency: 'EUR', monthly: 1333, annual: 16000 },
    { currency: 'JPY', monthly: 304, annual: 3650 },
    { currency: 'USD', monthly: 2900, annual: 34800 },
  ]);
});

test('rounds custom periods after summation, including exactly half a minor unit', () => {
  const a = subscription({ amount: '0.01', cycle: 'custom', customDays: '730' });
  expect(currencyTotals([a])).toEqual([{ currency: 'USD', monthly: 0, annual: 1 }]);
  expect(currencyTotals([a, a])).toEqual([{ currency: 'USD', monthly: 0, annual: 1 }]);
});

test('finds all expected payments in the 30-day window in date order', () => {
  const weekly = subscription({ cycle: 'weekly', nextCharge: '2026-04-10' });
  const trial = subscription({ status: 'trial', trialEnd: '2026-04-12', nextCharge: '2026-04-15' });
  const excluded = subscription({ nextCharge: '2026-05-10' });
  expect(upcomingCharges([excluded, trial, weekly], referenceDate).map(({ date }) => date)).toEqual([
    '2026-04-10', '2026-04-15', '2026-04-17', '2026-04-24', '2026-05-01', '2026-05-08',
  ]);
});

test('identifies recent and overdue reminders and ignores archived and out-of-window records', () => {
  const trial = subscription({ status: 'trial', trialEnd: '2026-04-13', nextCharge: '2026-04-13' });
  const overdue = subscription({ nextCharge: '2026-04-10' });
  const upcoming = subscription({ nextCharge: '2026-04-19' });
  expect(alertsFor([trial, upcoming, overdue, subscription({ nextCharge: '2026-04-20' }), subscription({ archived: true })], referenceDate)
    .map(({ item, date }) => [item.id, date])).toEqual([
    [overdue.id, '2026-04-08'], [trial.id, '2026-04-11'], [upcoming.id, '2026-04-17'],
  ]);
});

test('only active records older than 60 days without recent use count as unused', () => {
  expect(isUnused(subscription({ lastUsed: '2026-02-09' }), referenceDate)).toBe(false);
  expect(isUnused(subscription({ lastUsed: '2026-02-08' }), referenceDate)).toBe(true);
  expect(isUnused(subscription(), referenceDate)).toBe(true);
  expect(isUnused(subscription({ archived: true }), referenceDate)).toBe(false);
  expect(isUnused(subscription({ status: 'paused' }), referenceDate)).toBe(false);
});

test('duplicates are case-insensitive, with paused, trials and archives excluded', () => {
  const items = [subscription(), subscription({ category: 'software' }), subscription({ category: 'Music', archived: true }),
    subscription({ category: 'music' }), subscription({ category: 'MUSIC', status: 'paused' })];
  expect(duplicateCategories(items)).toEqual(new Set(['software']));
});

test.each([
  'javascript:alert(1)', 'data:text/html,irrelevant', 'http://example.test', '//example.test',
  'https://good.test\\@bad.test', 'https://good.test/ a',
])('rejects unsupported cancellation links (%s)', url => expect(safeCancelUrl(url)).toBeNull());

test('checks fractional amounts and invalid dates while preserving valid HTTPS and zero amounts', () => {
  const form = toForm(subscription());
  expect(validateForm({ ...form, amount: '0', cancelUrl: 'https://example.test/manage' }).item?.amountMinor).toBe(0);
  expect(validateForm({ ...form, amount: '1.25', currency: 'JPY' }).errors.amount).toBeDefined();
  expect(validateForm({ ...form, amount: '1e4', nextCharge: '2026-02-31' }).errors).toMatchObject({
    amount: expect.any(String), nextCharge: expect.any(String),
  });
});

test('rejects a cancellation URL with a synthetic user and password', () => {
  const url = new URL('https://example.test');
  url.username = 'synthetic';
  url.password = 'synthetic';
  expect(safeCancelUrl(url.href)).toBeNull();
});


test('converts both different minor-unit scales and aggregate costs with exact decimal rates', () => {
  const usd = subscription({ amount: '0.01' });
  const jpy = subscription({ currency: 'JPY', amount: '100' });
  const rates = { 'USD:LKR': '300.125', 'JPY:LKR': '2.335' };
  expect(convertedCharge(jpy, 'LKR', rates)).toBe(23350n);
  expect(convertedCharge(usd, 'LKR', rates)).toBe(300n);
  expect(convertedTotals([usd, jpy], 'LKR', rates)).toEqual({
    totals: [{ currency: 'LKR', monthly: 23650n, annual: 283802n }], missing: [],
  });
  expect(convertedTotals([usd, jpy], 'LKR', { 'JPY:LKR': '2.335' })).toEqual({
    totals: [{ currency: 'LKR', monthly: 23350n, annual: 280200n }], missing: ['USD'],
  });
  expect(convertedCharge(usd, 'LKR', {})).toBeNull();
  expect(formatAmount(987654321234567893n, 'LKR')).toBe('9,876,543,212,345,678.93');
});
