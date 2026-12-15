import { blankForm, validateForm } from '../../src/core/model';
import type { FormData } from '../../src/core/model';

export const referenceDate = '2026-04-10';

export function subscription(overrides: Partial<FormData> = {}) {
  const parsed = validateForm({
    ...blankForm('2025-12-31'), name: 'Synthetic Studio', category: 'Software', amount: '12.00',
    nextCharge: '2026-04-12', ...overrides,
  });
  if (!parsed.item) throw new Error(JSON.stringify(parsed.errors));
  return parsed.item;
}

export const csvTwenty = [
  'name,category,amount,currency,cycle,startDate,nextCharge',
  ...Array.from({ length: 20 }, (_, index) => {
    const valid = `Example ${index + 1},Media,9.50,USD,monthly,2026-01-01,2026-04-15`;
    if (index === 1) return valid.replace('9.50', '-1');
    if (index === 4) return valid.replace('USD', '???');
    if (index === 8) return valid.replace('2026-04-15', '2026-02-30');
    if (index === 14) return valid.replace('monthly', 'daily');
    if (index === 18) return valid.replace('Media', '');
    return valid;
  }),
].join('\r\n');
