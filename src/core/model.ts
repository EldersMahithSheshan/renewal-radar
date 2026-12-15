import { addDays, cycles, daysBetween, nextOccurrence, todayISO, validDate } from './dates';
import type { Cycle } from './dates';

export const statuses = ['active', 'trial', 'paused', 'cancelled'] as const;
export type Status = typeof statuses[number];

export interface Subscription {
  id: string;
  name: string;
  category: string;
  amountMinor: number;
  currency: string;
  cycle: Cycle;
  customDays: number;
  startDate: string;
  nextCharge: string;
  trialEnd: string;
  bufferDays: number;
  reminder: boolean;
  notes: string;
  cancelUrl: string;
  status: Status;
  lastUsed: string;
  archived: boolean;
}
export type FormData = Omit<Subscription, 'amountMinor' | 'customDays' | 'bufferDays'> & {
  amount: string;
  customDays: string;
  bufferDays: string;
};

export const currencies = Intl.supportedValuesOf('currency');

export function blankForm(date = todayISO()): FormData {
  return {
    id: crypto.randomUUID(), name: '', category: '', amount: '', currency: 'USD', cycle: 'monthly',
    customDays: '30', startDate: date, nextCharge: '', trialEnd: '', bufferDays: '2',
    reminder: true, notes: '', cancelUrl: '', status: 'active', lastUsed: '', archived: false,
  };
}

export function minorDigits(currency: string) {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
}

export function formatAmount(amount: number | bigint, currency: string) {
  const digits = minorDigits(currency);
  const format = new Intl.NumberFormat('en', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (typeof amount === 'number') return format.format(amount / 10 ** digits);
  const scale = 10n ** BigInt(digits);
  const fraction = String(amount % scale).padStart(digits, '0');
  return format.formatToParts(amount / scale).map(part => part.type === 'fraction' ? fraction : part.value).join('');
}

export function money(amount: number, currency: string) {
  return new Intl.NumberFormat('en', { style: 'currency', currency, currencyDisplay: 'code' })
    .format(amount / 10 ** minorDigits(currency));
}

function hasControl(text: string, allowWhitespace = false) {
  return [...text].some(character => {
    const code = character.charCodeAt(0);
    return (code < 32 || (code >= 127 && code <= 159))
      && !(allowWhitespace && (code === 9 || code === 10 || code === 13));
  });
}

export function safeCancelUrl(value: string) {
  if (!value || hasControl(value) || /[\s\\]/.test(value)) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function toForm({ amountMinor, customDays, bufferDays, ...item }: Subscription): FormData {
  const digits = minorDigits(item.currency);
  return { ...item, amount: (amountMinor / 10 ** digits).toFixed(digits), customDays: String(customDays), bufferDays: String(bufferDays) };
}

type Errors = Partial<Record<keyof FormData, string>>;

export function validateForm(form: FormData): { item?: Subscription; errors: Errors } {
  const { amount, customDays, bufferDays, ...fields } = form;
  const errors: Errors = {};
  for (const [key, maximum] of [['name', 100], ['category', 60], ['notes', 2000], ['cancelUrl', 2048]] as const) {
    fields[key] = fields[key].trim();
    if (fields[key].length > maximum) errors[key] = `Use ${maximum} characters or fewer.`;
    else if (hasControl(fields[key], key === 'notes')) errors[key] = 'Remove unsupported control characters.';
  }
  if (!fields.name) errors.name = 'Enter a subscription name.';
  if (!fields.category) errors.category = 'Enter a category.';
  if (!/^[\w-]{1,80}$/.test(fields.id)) errors.id = 'Invalid record identifier.';
  if (!statuses.includes(fields.status)) errors.status = 'Choose a valid status.';
  if (!cycles.includes(fields.cycle)) errors.cycle = 'Choose a valid billing cycle.';
  const currencyValid = currencies.includes(fields.currency);
  if (!currencyValid) errors.currency = 'Use a supported currency code.';
  const digits = currencyValid ? minorDigits(fields.currency) : 2;
  const [whole, fraction = ''] = amount.trim().split('.');
  const amountMinor = Number(whole) * 10 ** digits + Number(fraction.padEnd(digits, '0'));
  if (!/^\d{1,8}(?:\.\d{1,4})?$/.test(amount.trim()) || fraction.length > digits || !Number.isSafeInteger(amountMinor)) {
    errors.amount = `Enter a non-negative amount with at most ${digits} decimal places and 8 whole digits.`;
  }
  if (!validDate(fields.startDate)) errors.startDate = 'Enter a valid start date.';
  if (!validDate(fields.nextCharge)) errors.nextCharge = 'Enter a valid next charge date.';
  else if (fields.nextCharge < fields.startDate) errors.nextCharge = 'Use a date on or after the start date.';
  if ((fields.status === 'trial' || fields.trialEnd) && (!validDate(fields.trialEnd) || fields.trialEnd < fields.startDate)) {
    errors.trialEnd = 'Enter a trial end date on or after the start date.';
  } else if (fields.status === 'trial' && fields.nextCharge < fields.trialEnd && !errors.nextCharge) {
    errors.nextCharge = 'Use a date on or after the trial ends.';
  }
  if (fields.lastUsed && (!validDate(fields.lastUsed) || fields.lastUsed < fields.startDate)) {
    errors.lastUsed = 'Use a date on or after the start date.';
  }
  if (!/^\d{1,3}$/.test(bufferDays) || Number(bufferDays) > 365) errors.bufferDays = 'Enter a whole number from 0 to 365.';
  if (!/^\d{1,4}$/.test(customDays) || Number(customDays) < 1 || Number(customDays) > 3650) {
    errors.customDays = 'Enter a whole number from 1 to 3650.';
  }
  if (fields.cancelUrl && !safeCancelUrl(fields.cancelUrl)) errors.cancelUrl = 'Enter an HTTPS link without embedded credentials.';
  if (Object.keys(errors).length) return { errors };
  return { item: { ...fields, amountMinor, customDays: Number(customDays), bufferDays: Number(bufferDays) }, errors };
}

export function chargeDate(item: Subscription, today: string) {
  if (item.archived || item.status === 'paused' || item.status === 'cancelled') return null;
  if (item.status === 'trial') return item.nextCharge >= today ? item.nextCharge : null;
  return nextOccurrence(item.nextCharge, item.cycle, today, item.customDays);
}

export function cancellationDate(item: Subscription, today: string) {
  if (item.archived) return null;
  if (item.status === 'trial') return addDays(item.trialEnd, -item.bufferDays);
  const charge = chargeDate(item, today);
  return item.reminder && charge ? addDays(charge, -item.bufferDays) : null;
}

export function isUnused(item: Subscription, today: string) {
  return !item.archived && item.status === 'active' && daysBetween(item.lastUsed || item.startDate, today) > 60;
}

export function categoryKey(category: string) {
  return category.trim().toLowerCase();
}

export function duplicateCategories(items: Subscription[]) {
  const counts = new Map<string, number>();
  for (const item of items) {
    if (item.archived || item.status !== 'active') continue;
    const key = categoryKey(item.category);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return new Set([...counts].filter(([, count]) => count >= 2).map(([key]) => key));
}

export function annualRate(item: Subscription) {
  const cyclesPerYear = { weekly: 52, monthly: 12, quarterly: 4, annual: 1, custom: 365 / item.customDays };
  return item.amountMinor * cyclesPerYear[item.cycle];
}

function gcd(a: bigint, b: bigint): bigint {
  return b === 0n ? a : gcd(b, a % b);
}

type Fraction = [bigint, bigint];
export type ExchangeRates = Record<string, string>;

function addAmounts([a, b]: Fraction, [c, d]: Fraction): Fraction {
  const shared = gcd(b, d);
  return [a * (d / shared) + c * (b / shared), b / shared * d];
}

function roundAmount([n, d]: Fraction) {
  return (2n * n + d) / (2n * d);
}

function annualAmounts(items: Subscription[]) {
  const totals = new Map<string, Fraction>();
  for (const item of items) {
    if (item.archived || item.status !== 'active') continue;
    const denominator = BigInt(item.cycle === 'custom' ? item.customDays : 1);
    const multiplier = { weekly: 52n, monthly: 12n, quarterly: 4n, annual: 1n, custom: 365n }[item.cycle];
    totals.set(item.currency, addAmounts(totals.get(item.currency) ?? [0n, 1n], [BigInt(item.amountMinor) * multiplier, denominator]));
  }
  return totals;
}

export function currencyTotals(items: Subscription[]) {
  return [...annualAmounts(items)].sort(([a], [b]) => a.localeCompare(b)).map(([currency, [n, d]]) => ({
    currency, annual: Number(roundAmount([n, d])), monthly: Number(roundAmount([n, d * 12n])),
  }));
}

export function parseExchangeRate(value: string): Fraction | null {
  if (value !== value.trim() || !/^\d{1,8}(?:\.\d{1,8})?$/.test(value)) return null;
  const [whole, fractional = ''] = value.split('.');
  const numerator = BigInt(whole + fractional);
  return numerator > 0n ? [numerator, 10n ** BigInt(fractional.length)] : null;
}

export function rateKey(from: string, to: string) {
  return `${from}:${to}`;
}

function convert([n, d]: Fraction, from: string, to: string, rates: ExchangeRates): Fraction | null {
  if (from === to || n === 0n) return [n, d];
  const rate = parseExchangeRate(rates[rateKey(from, to)] ?? '');
  if (!rate) return null;
  return [
    n * rate[0] * 10n ** BigInt(minorDigits(to)),
    d * rate[1] * 10n ** BigInt(minorDigits(from)),
  ];
}

export function convertedCharge(item: Subscription, currency: string, rates: ExchangeRates) {
  const amount = convert([BigInt(item.amountMinor), 1n], item.currency, currency, rates);
  return amount && roundAmount(amount);
}

export function convertedTotals(items: Subscription[], currency: string, rates: ExchangeRates) {
  let total: Fraction = [0n, 1n];
  let included = 0;
  const missing: string[] = [];
  for (const [from, annual] of annualAmounts(items)) {
    const converted = convert(annual, from, currency, rates);
    if (converted) {
      total = addAmounts(total, converted);
      included++;
    } else missing.push(from);
  }
  return {
    totals: included ? [{
      currency, annual: roundAmount(total), monthly: roundAmount([total[0], total[1] * 12n]),
    }] : [],
    missing: missing.sort(),
  };
}

export function upcomingCharges(items: Subscription[], today: string) {
  return items.flatMap(item => {
    const charges: { item: Subscription; date: string }[] = [];
    let date = chargeDate(item, today);
    while (date && daysBetween(today, date) < 30) {
      charges.push({ item, date });
      date = item.status === 'active'
        ? nextOccurrence(item.nextCharge, item.cycle, addDays(date, 1), item.customDays)
        : null;
    }
    return charges;
  }).sort((a, b) => a.date.localeCompare(b.date) || a.item.name.localeCompare(b.item.name));
}

export function alertsFor(items: Subscription[], today: string) {
  return items.flatMap(item => {
    const deadline = cancellationDate(item, today);
    const trial = !item.archived && item.status === 'trial' ? item.trialEnd : null;
    const due = deadline && daysBetween(today, deadline) <= 7 ? deadline : null;
    const ending = trial && daysBetween(today, trial) <= 7 ? trial : null;
    return due || ending ? [{ item, deadline: due, trial: ending, date: due ?? ending! }] : [];
  }).sort((a, b) => a.date.localeCompare(b.date));
}
