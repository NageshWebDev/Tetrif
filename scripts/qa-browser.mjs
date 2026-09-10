/**
 * Browser QA — auto gravity schedule.
 */
import { chromium } from 'playwright';

const BASE = process.env.GG_URL || 'http://localhost:5174';
const results = [];

function pass(name, detail = '') {
  results.push({ ok: true, name, detail });
  console.log(`  PASS  ${name}${detail ? ` — ${detail}` : ''}`);
}
function fail(name, detail = '') {
  results.push({ ok: false, name, detail });
  console.log(`  FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function waitPhase(page, phase, timeout = 10000) {
  await page.waitForFunction(
    (ph) => document.querySelector('.gg-app')?.getAttribute('data-phase') === ph,
    phase,
    { timeout },
  );
}

async function waitAnyPhase(page, phases, timeout = 10000) {
  await page.waitForFunction(
    (list) => list.includes(document.querySelector('.gg-app')?.getAttribute('data-phase')),
    phases,
    { timeout },
  );
}

async function hardDrop(page) {
  await page.keyboard.press('Space');
  await waitAnyPhase(page, ['placing', 'gameOver', 'clearing', 'animatingGravity']);
  await waitAnyPhase(page, ['placing', 'gameOver']);
  return (await page.locator('.gg-app').getAttribute('data-phase')) === 'placing';
}

async function main() {
  console.log(`\nGravity Grid QA (auto gravity) @ ${BASE}\n`);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  try {
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await waitPhase(page, 'placing');
    pass('Starts in placing');

    if ((await page.locator('.gg-ghost.falling').count()) > 0) pass('Falling piece visible');
    else fail('Falling piece visible');

    if ((await page.locator('.gg-stat-gravity-cur').count()) === 1) pass('Current gravity shown');
    else fail('Current gravity shown');

    if ((await page.locator('.gg-stat-gravity-next').count()) === 1) pass('Next gravity shown');
    else fail('Next gravity shown');

    if (await hardDrop(page)) pass('Hard drop returns to placing');
    else fail('Hard drop returns to placing');

    if ((await page.locator('.gg-ghost.falling').count()) > 0) pass('Next piece falling');
    else fail('Next piece falling');

    await page.screenshot({ path: 'qa-screenshot.png', fullPage: true });
    pass('Screenshot');
  } catch (err) {
    fail('Unhandled', err instanceof Error ? err.message : String(err));
  } finally {
    await browser.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\nResults: ${results.length - failed.length}/${results.length} passed\n`);
  process.exit(failed.length ? 1 : 0);
}

main();
