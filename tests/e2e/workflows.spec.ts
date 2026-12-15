import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { csvTwenty } from '../unit/fixtures';
import { importCsv, populate, seed, start } from './fixtures';

test('keyboard-only first-run journey and trial reminder export', async ({ page }) => {
  await start(page);
  const firstAdd = page.getByRole('button', { name: 'Add your first subscription' });
  for (let i = 0; i < 25; i++) {
    if (await firstAdd.evaluate(element => element === document.activeElement)) break;
    await page.keyboard.press('Tab');
  }
  await expect(firstAdd).toBeFocused();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Add subscription' });
  const name = dialog.getByLabel('Name', { exact: true });
  async function tabTo(label: string) {
    const input = dialog.getByLabel(label, { exact: true });
    for (let i = 0; i < 50; i++) {
      if (await input.evaluate(element => element === document.activeElement)) break;
      await page.keyboard.press('Tab');
    }
    await expect(input).toBeFocused();
  }
  await tabTo('Name');
  await page.keyboard.type('Demo Trial');
  await tabTo('Category');
  await page.keyboard.type('Education');
  await tabTo('Amount');
  await page.keyboard.type('12.99');
  await tabTo('Status');
  await page.keyboard.press('f');
  await expect(dialog.getByLabel('Status', { exact: true })).toHaveValue('trial');
  await tabTo('Next charge date');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('04132026');
  await tabTo('Trial end date');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.type('04132026');
  await expect(dialog.getByLabel('Next charge date')).toHaveValue('2026-04-13');
  await expect(dialog.getByLabel('Trial end date')).toHaveValue('2026-04-13');
  const save = dialog.getByRole('button', { name: 'Save subscription' });
  for (let i = 0; i < 25; i++) {
    if (await save.evaluate(element => element === document.activeElement)) break;
    await page.keyboard.press('Tab');
  }
  await expect(save).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeHidden();
  await expect(page.getByText('Demo Trial saved.')).toBeVisible();
  await expect(page.getByText('Cancel by Apr 11, 2026')).toBeVisible();
  await expect(page.getByText('Trial ends Apr 13, 2026')).toBeVisible();
  await expect(name).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeFocused();
  const reminders = page.getByRole('button', { name: 'Export reminders' });
  for (let i = 0; i < 25; i++) {
    if (await reminders.evaluate(element => element === document.activeElement)) break;
    await page.keyboard.press('Tab');
  }
  await expect(reminders).toBeFocused();
  await page.keyboard.press('Enter');
  const download = page.getByRole('button', { name: 'Download ICS' });
  for (let i = 0; i < 5; i++) {
    if (await download.evaluate(element => element === document.activeElement)) break;
    await page.keyboard.press('Tab');
  }
  await expect(download).toBeFocused();
  const [file] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  expect(await readFile((await file.path())!, 'utf8')).toContain('DTSTART;VALUE=DATE:20260411');
});

test('review, edit and cancel a trial, then filter, archive, unarchive and delete', async ({ page }) => {
  await start(page);
  await populate(page);
  const summary = page.getByRole('region', { name: 'Overview' });
  await expect(summary).toContainText('26.98');
  await expect(summary).toContainText('22.00');
  await page.getByRole('link', { name: 'Alerts', exact: true }).click();
  await page.getByRole('button', { name: /Canvas Studio/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Apr 11, 2026');
  await page.getByRole('button', { name: 'Edit subscription' }).click();
  await page.getByLabel('Cancellation link (optional)').fill('javascript:alert(1)');
  await page.getByRole('button', { name: 'Save subscription' }).click();
  await expect(page.getByText('Enter an HTTPS link without embedded credentials.')).toBeVisible();
  await expect(page.getByLabel('Cancellation link (optional)')).toBeFocused();
  await page.getByLabel('Cancellation link (optional)').fill('https://example.test/cancel');
  await page.getByRole('button', { name: 'Save subscription' }).click();
  await page.getByRole('button', { name: /Canvas Studio/ }).click();
  const link = page.getByRole('link', { name: 'Open cancellation site' });
  await expect(link).toHaveAttribute('href', 'https://example.test/cancel');
  await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  await page.context().route('https://example.test/cancel', route => route.fulfill({
    contentType: 'text/html',
    body: '<title>Synthetic cancellation site</title><h1>Synthetic cancellation site</h1>',
  }));
  const [popup] = await Promise.all([page.waitForEvent('popup'), link.click()]);
  await expect(popup.getByRole('heading', { name: 'Synthetic cancellation site' })).toBeVisible();
  expect(await popup.evaluate(() => ({ opener: window.opener, referrer: document.referrer }))).toEqual({
    opener: null, referrer: '',
  });
  await popup.close();
  await page.getByRole('button', { name: 'Mark cancelled' }).click();
  await expect(page.getByRole('dialog').getByText('Cancelled', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByRole('button', { name: /Canvas Studio/ })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Alerts', exact: true })).toBeFocused();
  await page.getByRole('link', { name: 'Subscriptions', exact: true }).click();
  await page.getByLabel('Search by name').fill('film');
  await expect(page.getByRole('row')).toHaveCount(2);
  await page.getByRole('button', { name: /Filmroom/ }).click();
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(page.getByRole('dialog').getByText('Archived', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await expect(page.getByText('No matching subscriptions')).toBeVisible();
  await page.getByLabel('Status', { exact: true }).selectOption('archived');
  await page.getByRole('button', { name: /Filmroom/ }).click();
  await page.getByRole('button', { name: 'Unarchive' }).click();
  await expect(page.getByRole('dialog').getByText('Active', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await page.getByRole('button', { name: 'Delete subscription', exact: true }).click();
  await expect(page.getByText('Filmroom deleted.')).toBeVisible();
  await page.getByLabel('Status', { exact: true }).selectOption('');
  await expect(page.getByRole('button', { name: /Filmroom/ })).toHaveCount(0);
});

test('imports valid CSV rows, downloads both formats, resets, and restores a byte-identical backup', async ({ page }) => {
  await start(page);
  await importCsv(page, csvTwenty);
  await expect(page.getByText('15 valid · 5 invalid')).toBeVisible();
  await expect(page.getByRole('list', { name: 'CSV row errors' }).getByRole('listitem')).toHaveCount(5);
  await expect(page.getByText('Row 20', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Import valid rows' }).click();
  await expect(page.getByText('15 imported · 5 skipped.')).toBeVisible();
  async function fileFrom(name: string) {
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]);
    return readFile((await file.path())!);
  }
  const csv = await fileFrom('Export CSV');
  expect(csv.toString()).toContain('renewalRadarCSVv1,name');
  const JSONBackup = await fileFrom('Export JSON');
  expect(JSON.parse(JSONBackup.toString()).items).toHaveLength(15);
  await page.getByRole('button', { name: 'Reset local data' }).click();
  await page.getByRole('button', { name: 'Delete all local data' }).click();
  await expect(page.getByText('Local data deleted.')).toBeVisible();
  expect(JSON.parse((await fileFrom('Export JSON')).toString()).items).toHaveLength(0);
  await page.getByLabel('Restore JSON').setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: JSONBackup });
  await page.getByRole('button', { name: 'Replace and restore' }).click();
  await expect(page.getByText('15 records restored.')).toBeVisible();
  expect(await fileFrom('Export JSON')).toEqual(JSONBackup);
});

test('quick-add prefills template metadata and retains user-entered amount and next date', async ({ page }) => {
  await start(page);
  await page.getByRole('button', { name: 'Add subscription', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Microsoft 365' }).click();
  await expect(dialog.getByLabel('Name', { exact: true })).toHaveValue('Microsoft 365');
  await expect(dialog.getByLabel('Billing cycle')).toHaveValue('annual');
  await expect(dialog.getByLabel('Category', { exact: true })).toHaveValue('Software');
  await expect(dialog.getByLabel('Amount', { exact: true })).toHaveValue('');
  await expect(dialog.getByLabel('Next charge date')).toHaveValue('');
  await dialog.getByRole('button', { name: 'Save subscription' }).click();
  await expect(dialog.getByLabel('Amount', { exact: true })).toBeFocused();
  await expect(dialog.getByText(/Enter a non-negative amount/)).toBeVisible();
  await dialog.getByLabel('Amount', { exact: true }).fill('23.46');
  await dialog.getByLabel('Next charge date').fill('2026-04-12');
  await dialog.getByRole('button', { name: 'Save subscription' }).click();
  await expect(page.getByText('Microsoft 365 saved.')).toBeVisible();
});


test('dashboard converts billed amounts and totals to Sri Lankan rupees with locally saved rates', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await start(page);
  const currency = page.getByLabel('Spending currency');
  await expect(currency).toHaveValue('');
  await importCsv(page, seed + '\nLocal Stream,Entertainment,1250.50,LKR,monthly,2026-01-09,2026-04-14,,active,2026-04-09');
  await page.getByRole('button', { name: 'Import valid rows' }).click();
  await expect(page.getByText('7 imported · 0 skipped.')).toBeVisible();
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();

  const totals = page.getByRole('region', { name: 'Overview' });
  const payments = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Upcoming payments', exact: true }) });
  const filmroom = payments.getByRole('button', { name: /Filmroom/ });
  await expect(totals).toContainText('USD');
  await currency.selectOption('LKR');
  await expect(filmroom).toContainText('Exchange rate needed');
  await expect(totals).toContainText('excludes EUR, USD');
  const usd = page.getByLabel('1 USD in LKR', { exact: true });
  await usd.fill('0');
  await page.getByRole('button', { name: 'Save rates' }).click();
  await expect(usd).toHaveAttribute('aria-invalid', 'true');

  await usd.fill('300');
  await page.getByRole('button', { name: 'Save rates' }).click();
  await expect(filmroom).toContainText('LKR 4,497.00');
  await expect(filmroom).toContainText('USD 14.99');
  await expect(totals).toContainText('excludes EUR');
  await page.getByLabel('1 EUR in LKR', { exact: true }).fill('330');
  await page.getByRole('button', { name: 'Save rates' }).click();
  await expect(totals).toContainText('16,604.50');
  await expect(totals).toContainText('199,254.00');
  await expect(totals).not.toContainText('excludes');

  await page.reload();
  await expect(currency).toHaveValue('LKR');
  await expect(usd).toHaveValue('300');
  await expect(filmroom).toContainText('LKR 4,497.00');
  await filmroom.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('USD 14.99');
  await page.keyboard.press('Escape');
  await currency.selectOption('');
  await expect(totals).toContainText('USD');
  await expect(totals).toContainText('LKR');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
