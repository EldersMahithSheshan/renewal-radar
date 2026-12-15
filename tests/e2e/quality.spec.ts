import { expect, test } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
import { importCsv, populate, start } from './fixtures';

const widths = [360, 768, 1280];

for (const width of widths) test(`responsive dashboard and subscriptions at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 360 ? 900 : 920 });
  await start(page);
  await populate(page);
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth === window.innerWidth);
  expect(await noOverflow()).toBe(true);
  expect(await page.getByRole('link', { name: 'Subscriptions' }).evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44);
  if (process.env.RENEWAL_SCREENSHOTS) {
    await mkdir(process.env.RENEWAL_SCREENSHOTS, { recursive: true });
    await page.reload();
    await expect(page.getByText('Filmroom', { exact: true }).first()).toBeVisible();
    await page.screenshot({ path: `${process.env.RENEWAL_SCREENSHOTS}/dashboard-${width}.png` });
  }
  await page.getByRole('link', { name: 'Subscriptions' }).click();
  await expect(page.getByRole('table', { name: 'Subscriptions and trials' })).toBeVisible();
  expect(await noOverflow()).toBe(true);
  const add = page.getByRole('button', { name: 'Add subscription', exact: true });
  await add.click();
  const dialog = page.getByRole('dialog');
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 2)).toBe(true);
  await expect(dialog.getByRole('button', { name: 'Close dialog' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(add).toBeFocused();
});

test('local CRUD and calendar work offline and no application data crosses the network', async ({ page, context, baseURL }) => {
  const traffic: { url: string; method: string; body: string | null }[] = [];
  const sockets: string[] = [];
  context.on('request', request => traffic.push({ url: request.url(), method: request.method(), body: request.postData() }));
  page.on('websocket', socket => sockets.push(socket.url()));
  await start(page);
  await populate(page);
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText('Filmroom', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: 'Add subscription', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('Private synthetic sentinel');
  await page.getByLabel('Category', { exact: true }).fill('Testing');
  await page.getByLabel('Amount', { exact: true }).fill('4.25');
  await page.getByLabel('Next charge date').fill('2026-04-18');
  await page.getByRole('button', { name: 'Save subscription' }).click();
  await expect(page.getByText('Private synthetic sentinel saved.')).toBeVisible();
  await page.getByRole('button', { name: 'Export reminders' }).click();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download ICS' }).click()]);
  expect(await readFile((await file.path())!, 'utf8')).toContain('Private synthetic sentinel');
  if (process.env.RENEWAL_CALENDAR_FIXTURE) await file.saveAs(process.env.RENEWAL_CALENDAR_FIXTURE);
  await page.reload();
  await expect(page.getByRole('button', { name: /Private synthetic sentinel/ }).first()).toBeVisible();
  await context.setOffline(false);
  await page.getByRole('link', { name: 'Subscriptions' }).click();
  await page.getByRole('button', { name: /Private synthetic sentinel/ }).click();
  await page.getByRole('button', { name: 'Edit subscription' }).click();
  await page.getByLabel('Notes (optional)').fill('Offline test contains synthetic data only.');
  await page.getByRole('button', { name: 'Save subscription' }).click();
  await expect(page.getByText('Private synthetic sentinel saved.')).toBeVisible();
  expect(traffic.length).toBeGreaterThan(0);
  const shellPath = /^\/(?:index\.html|sw\.js|manifest\.webmanifest|icon(?:-(?:192|512))?\.(?:svg|png)|assets\/index-[\w-]+\.(?:css|js))?$/;
  expect(traffic.filter(request => {
    const url = new URL(request.url);
    return url.origin !== baseURL || !shellPath.test(url.pathname) || url.search || url.hash
      || request.method !== 'GET' || request.body;
  })).toEqual([]);
  expect(sockets).toEqual([]);
});

test('production CSP blocks inline execution and markup is rendered as text', async ({ page }) => {
  await start(page);
  const response = await page.request.get('/');
  const headers = response.headers();
  expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['referrer-policy']).toBe('no-referrer');
  const policy = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
  expect(policy).toContain("default-src 'none'");
  expect(policy).toContain("connect-src 'self'");
  await page.evaluate(() => {
    const script = document.createElement('script');
    script.textContent = 'document.documentElement.dataset.cspProbe = "executed"';
    document.head.append(script);
  });
  await expect(page.locator('html')).not.toHaveAttribute('data-csp-probe', 'executed');
  await page.getByRole('button', { name: 'Add subscription', exact: true }).click();
  await page.getByLabel('Name', { exact: true }).fill('<b>Synthetic tag</b>');
  await page.getByLabel('Category', { exact: true }).fill('Testing');
  await page.getByLabel('Amount', { exact: true }).fill('0');
  await page.getByLabel('Next charge date').fill('2026-04-18');
  await page.getByRole('button', { name: 'Save subscription' }).click();
  await expect(page.getByText('<b>Synthetic tag</b>', { exact: true }).first()).toBeVisible();
  await expect(page.locator('b').filter({ hasText: 'Synthetic tag' })).toHaveCount(0);
});

test('axe checks dashboard, subscriptions, alerts, the add dialog and CSV review', async ({ page }) => {
  const path = process.env.RENEWAL_AXE_PATH;
  expect(path, 'Set RENEWAL_AXE_PATH to the standalone axe-core script').toBeTruthy();
  await page.addInitScript({ path });
  await start(page);
  async function audit(label: string) {
    const findings = await page.evaluate(async () => {
      const axe = (window as Window & { axe?: { run: () => Promise<{ violations: { id: string; impact: string; nodes: { target: string[] }[] }[] }> } }).axe;
      if (!axe) throw new Error('axe-core did not load');
      return (await axe.run()).violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) }));
    });
    expect(findings, label).toEqual([]);
  }
  await audit('First-run dashboard');
  await populate(page);
  await audit('Populated dashboard');
  await page.getByRole('link', { name: 'Subscriptions' }).click();
  await audit('Subscriptions');
  await page.getByRole('link', { name: 'Alerts' }).click();
  await audit('Alerts');
  await page.getByRole('button', { name: 'Add subscription', exact: true }).click();
  await audit('Subscription editor');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await importCsv(page);
  await audit('CSV mapping');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.setViewportSize({ width: 360, height: 900 });
  await page.getByRole('link', { name: 'Subscriptions' }).click();
  await audit('Mobile subscriptions');
  await page.getByRole('link', { name: 'Dashboard' }).click();
  await audit('Mobile dashboard');
  await page.getByLabel('Spending currency').selectOption('LKR');
  await expect(page.getByRole('form', { name: 'Exchange rates' })).toBeVisible();
  await audit('Mobile exchange-rate form');
});

test('mobile-throttled LCP and CLS satisfy initial load budgets', async ({ page, context }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const cdp = await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1_600_000 / 8, uploadThroughput: 750_000 / 8 });
  await page.addInitScript(() => {
    const timing = { lcp: 0, cls: 0 };
    Object.assign(window, { radarTiming: timing });
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) timing.lcp = entry.startTime;
    }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver(list => {
      for (const entry of list.getEntries() as (PerformanceEntry & { hadRecentInput: boolean; value: number })[]) {
        if (!entry.hadRecentInput) timing.cls += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await start(page);
  await expect.poll(() => page.evaluate(() => (window as unknown as { radarTiming: { lcp: number } }).radarTiming.lcp)).toBeGreaterThan(0);
  const { lcp, cls } = await page.evaluate(() => (window as unknown as { radarTiming: { lcp: number; cls: number } }).radarTiming);
  console.log(`Mobile LCP ${Math.round(lcp)} ms, CLS ${cls.toFixed(3)}`);
  expect(lcp).toBeLessThan(2500);
  expect(cls).toBeLessThanOrEqual(0.1);
});

test('local storage failure is announced and the retry restores onboarding', async ({ page }) => {
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function () {
      IDBFactory.prototype.open = open;
      throw new DOMException('Synthetic one-time storage failure.', 'InvalidStateError');
    };
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Couldn’t open local storage' })).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Synthetic one-time storage failure.');
  await expect(page.getByRole('button', { name: 'Add subscription', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Retry storage' }).click();
  await expect(page.getByRole('button', { name: 'Add your first subscription' })).toBeEnabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
