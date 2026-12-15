import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export const seed = [
  'name,category,amount,currency,cycle,startDate,nextCharge,trialEnd,status,lastUsed',
  'Filmroom,Entertainment,14.99,USD,monthly,2026-01-09,2026-04-12,,active,2026-04-08',
  'Canvas Studio,Software,19.00,USD,monthly,2026-01-09,2026-04-13,2026-04-13,trial,',
  'CloudShelf,Storage,3.49,USD,monthly,2026-01-09,2026-04-15,,active,2026-04-09',
  'Studio Notes,Software,12.00,EUR,monthly,2026-01-09,2026-04-20,,active,2026-04-04',
  'Daybreak Radio,Music,8.50,USD,monthly,2026-01-09,2026-04-25,,active,',
  'Focus Desk,Software,30.00,EUR,quarterly,2026-01-09,2026-05-06,,active,2026-04-09',
].join('\n');

export async function start(page: Page) {
  await page.clock.setFixedTime(new Date('2026-04-10T16:00:00Z'));
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Add subscription', exact: true })).toBeEnabled();
}

export async function importCsv(page: Page, csv = seed) {
  await page.getByRole('link', { name: 'Data', exact: true }).click();
  await page.getByLabel('Choose CSV file').setInputFiles({
    name: 'subscriptions.csv', mimeType: 'text/csv', buffer: Buffer.from(csv),
  });
  await expect(page.getByRole('dialog', { name: 'Review CSV import' })).toBeVisible();
}

export async function populate(page: Page) {
  await importCsv(page);
  await page.getByRole('button', { name: 'Import valid rows' }).click();
  await expect(page.getByText('6 imported · 0 skipped.')).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByText('Filmroom', { exact: true }).first()).toBeVisible();
}
