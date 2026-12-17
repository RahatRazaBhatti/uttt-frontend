import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdirSync, writeFileSync } from 'node:fs';

const shots = process.env.SHOTS;
const snap = async (p: Page, n: string) => { if (shots) await p.screenshot({ path: `${shots}/${n}.png` }); };

async function setupPvP(page: Page, a = 'Ayesha', b = 'Noor') {
  await page.goto('/'); await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'Play with a friend' }).click();
  await page.getByLabel('Player 1 name').fill(a); await page.getByLabel('Player 2 name').fill(b);
}
async function finish(page: Page) {
  const end = Date.now() + 90000;
  while (Date.now() < end) {
    if (await page.locator('.result').count()) return;
    const c = page.locator('.cell.can').first();
    if (await c.count()) { await c.click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(25); } else await page.waitForTimeout(100);
  }
}

test('stickers and emoji are chosen and shown on the board; duplicates are blocked', async ({ page }) => {
  await setupPvP(page);
  await page.getByRole('group', { name: 'Mark type for player 1' }).getByRole('button', { name: 'Emoji' }).click();
  await page.getByRole('button', { name: '🦄' }).first().click();
  await page.getByRole('group', { name: 'Mark type for player 2' }).getByRole('button', { name: 'Emoji' }).click();
  await expect(page.getByRole('button', { name: '🦄' }).nth(1)).toBeDisabled();
  await page.getByRole('group', { name: 'Mark type for player 2' }).getByRole('button', { name: 'Stickers' }).click();
  await page.getByRole('button', { name: 'Mango' }).click();
  await snap(page, 'setup');
  await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.locator('.announce')).toContainText('goes first');
  await snap(page, 'first');
  await page.locator('[data-i="40"]').click();
  await expect(page.locator('.mk-emoji, .mk-sticker').nth(2)).toBeVisible();
});

test('typed emoji, and a rejected move shows a clear message without changing the board', async ({ page }) => {
  await setupPvP(page);
  await page.getByRole('group', { name: 'Mark type for player 1' }).getByRole('button', { name: 'Emoji' }).click();
  await page.getByLabel('Any emoji for player 1').fill('🐢');
  await page.getByRole('button', { name: 'Use emoji' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await page.locator('[data-i="4"]').click(); // board 0 cell 4 sends the opponent to board 4
  await expect(page.locator('.placed')).toHaveCount(1); const filled = 1;
  await page.locator('[data-i="72"]').click({ force: true });
  await expect(page.locator('.msg')).toHaveText('You must play in the highlighted board.');
  expect(await page.locator('.placed').count()).toBe(filled);
  await page.locator('[data-i="36"]').click();
  await expect(page.locator('.placed')).toHaveCount(filled + 1);
});

test('uploaded picture is used and never sent to the server', async ({ page }) => {
  const bodies: string[] = []; page.on('request', (r) => { if (r.url().includes('/api/')) bodies.push(r.postData() ?? ''); });
  await setupPvP(page);
  await page.getByRole('group', { name: 'Mark type for player 1' }).getByRole('button', { name: 'Your picture' }).click();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z/C/HgAGgwJ/lK3Q6wAAAABJRU5ErkJggg==', 'base64');
  await page.locator('input[type=file]').setInputFiles({ name: 'me.png', mimeType: 'image/png', buffer: png });
  await expect(page.locator('.current-mark .mk-image')).toBeVisible();
  await page.getByRole('button', { name: 'Start game' }).click();
  await page.locator('[data-i="40"]').click();
  await expect(page.locator('.placed')).toHaveCount(1);
  expect(bodies.join('')).not.toContain('data:image');
});

test('vs computer plays to a result, scores, reviews, analyses and shares', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/'); await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByLabel('Player 1 name').fill('Hamza');
  await page.getByRole('button', { name: 'Easy' }).click();
  await page.getByRole('button', { name: 'Start game' }).click();
  await page.waitForTimeout(1800); await snap(page, 'game');
  await finish(page);
  await expect(page.locator('.result h1')).toBeVisible(); await page.waitForTimeout(700); await snap(page, 'result');
  const total = await page.locator('.chip-score').allTextContents();
  const draws = (await page.locator('.draws').textContent())!;
  expect(total.map(Number).reduce((a, b) => a + b) + Number(draws.match(/\d+/)![0])).toBe(1);
  await page.getByRole('button', { name: 'Review game' }).click();
  await page.getByRole('button', { name: 'Analyse this game' }).click();
  await expect(page.locator('.chart svg')).toBeVisible({ timeout: 30000 }); await snap(page, 'review');
  await page.getByRole('button', { name: 'Share replay' }).click();
  await expect(page.getByRole('status').last()).toContainText('replay=', { timeout: 10000 });
  const url = (await page.getByRole('status').last().textContent())!.match(/http\S+/)![0];
  await page.goto(url); await expect(page.locator('#ply')).toBeVisible();
});

test('falls back to offline when the server is unreachable', async ({ page }) => {
  await page.route('**/api/v1/**', (r) => r.abort());
  await setupPvP(page); await page.getByRole('button', { name: 'Start game' }).click();
  await expect(page.locator('.draws')).toContainText('playing offline');
  await page.locator('[data-i="40"]').click(); await expect(page.locator('.placed')).toHaveCount(1);
});

test('lost response: the retry applies the move once', async ({ page }) => {
  await setupPvP(page); await page.getByRole('button', { name: 'Start game' }).click();
  await page.evaluate(() => { // the server applies the move but its reply is lost
    const real = window.fetch; let dropped = false;
    window.fetch = async (u: any, o: any) => { const r = await real(u, o); if (!dropped && String(u).endsWith('/moves')) { dropped = true; throw new TypeError('lost'); } return r; };
  });
  await page.locator('[data-i="40"]').click();
  await expect(page.locator('.msg')).toHaveText('Connection problem, please try again.');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.placed')).toHaveCount(1); await expect(page.locator('.msg')).toHaveText('');
});

test('rapid repeated clicks do not break the game', async ({ page }) => {
  await setupPvP(page); await page.getByRole('button', { name: 'Start game' }).click();
  await page.locator('[data-i="40"]').click({ clickCount: 8, delay: 1 });
  await expect(page.locator('.placed')).toHaveCount(1);
});

test('keyboard can move around and play', async ({ page }) => {
  await setupPvP(page); await page.getByRole('button', { name: 'Start game' }).click();
  await page.locator('[data-i="40"]').focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-i="41"]')).toBeFocused(); await page.keyboard.press('Enter');
  await expect(page.locator('.placed')).toHaveCount(1);
});

test('hint highlights a playable cell', async ({ page }) => {
  await setupPvP(page); await page.getByRole('button', { name: 'Start game' }).click();
  await page.getByRole('button', { name: 'Show a hint' }).click();
  await expect(page.locator('.cell.hint.can')).toHaveCount(1, { timeout: 8000 });
  await expect(page.locator('.placed')).toHaveCount(0);
});

test('installed app opens with no connection', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload(); await page.waitForTimeout(800); // this load fills the cache
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toBeVisible();
  await context.setOffline(false);
});

test('sound can be switched off and stays off', async ({ page }) => {
  await page.goto('/');
  const t = page.getByRole('button', { name: 'Turn sound off' });
  await t.click(); await expect(page.getByRole('button', { name: 'Turn sound on' })).toHaveAttribute('aria-pressed', 'false');
  await page.reload(); await expect(page.getByRole('button', { name: 'Turn sound on' })).toBeVisible();
});

test('tutorial and demo', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Learn the rules' }).click();
  await page.getByRole('button', { name: 'Next' }).click(); await snap(page, 'tutorial');
  await page.locator('[data-i="38"]').click(); await expect(page.getByText('Your cell sends your opponent')).toBeVisible();
  await page.goto('/'); await page.getByRole('button', { name: 'Watch the computers play' }).click();
  await expect(page.locator('.placed').first()).toBeVisible({ timeout: 5000 });
});

for (const [w, h] of [[360, 740], [768, 1024], [1920, 1080]] as const) test(`layout at ${w}px`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await setupPvP(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Start game' }).click(); await page.waitForTimeout(1700);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const box = (await page.locator('[data-i="40"]').boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(32); expect(box.height).toBeGreaterThanOrEqual(32);
  await snap(page, `w${w}`);
});

test('no serious accessibility violations', async ({ page }) => {
  const check = async () => { const r = await new AxeBuilder({ page }).analyze(); expect(r.violations.filter((v) => ['serious', 'critical'].includes(v.impact!)).map((v) => v.id + ': ' + v.nodes[0]!.html.slice(0, 120))).toEqual([]); };
  await page.goto('/'); await snap(page, 'home'); await check();
  await page.getByRole('button', { name: 'Play', exact: true }).click(); await check();
  await page.getByLabel('Player 1 name').fill('A'); await page.getByRole('button', { name: 'Easy' }).click();
  await page.getByRole('button', { name: 'Start game' }).click(); await page.waitForTimeout(2200); await check();
});

test('measure frontend response, memory and writes evidence', async ({ page }) => {
  await setupPvP(page); await page.getByRole('button', { name: 'Start game' }).click(); await page.waitForTimeout(1700);
  await page.locator('[data-i="4"]').click(); await expect(page.locator('.placed')).toHaveCount(1);
  const samples: number[] = [];
  for (let i = 0; i < 20; i++) {
    samples.push(await page.evaluate(() => new Promise<number>((ok) => {
      const msg = document.querySelector('.msg')!; msg.textContent = 'x'; // the rejected-move message replaces this
      const o = new MutationObserver(() => { if (msg.textContent !== 'x') { o.disconnect(); ok(performance.now() - t); } });
      o.observe(msg, { childList: true, characterData: true, subtree: true });
      const t = performance.now(); (document.querySelector('[data-i="72"]') as HTMLElement).click();
      setTimeout(() => { o.disconnect(); ok(performance.now() - t); }, 1000);
    })));
    await page.reload(); await setupPvP(page); await page.getByRole('button', { name: 'Start game' }).click(); await page.waitForTimeout(1600);
    await page.locator('[data-i="4"]').click(); await expect(page.locator('.placed')).toHaveCount(1);
  }
  const heap = await page.evaluate(() => (performance as any).memory?.usedJSHeapSize ?? 0);
  samples.sort((a, b) => a - b);
  mkdirSync('docs/evidence/data', { recursive: true });
  writeFileSync('docs/evidence/data/frontend.json', JSON.stringify({ rejectMessageMsP95: samples[Math.floor(samples.length * 0.95)], rejectMessageMsMax: samples.at(-1), heapMB: heap / 1048576 }, null, 1));
  expect(samples.at(-1)!).toBeLessThan(200);
});
