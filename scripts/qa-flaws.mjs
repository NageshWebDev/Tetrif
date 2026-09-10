/**
 * Exploratory flaw hunt against live server.
 */
import { chromium } from 'playwright';

const BASE = process.env.GG_URL || 'http://localhost:5174';

async function waitPlacing(page) {
  await page.waitForFunction(
    () => document.querySelector('.gg-app')?.getAttribute('data-phase') === 'placing',
    { timeout: 15000 },
  );
}

async function placeSomewhere(page) {
  await page.keyboard.press('Space');
  await page.waitForTimeout(40);
  return (await page.locator('.gg-app').getAttribute('data-phase')) === 'choosingGravity';
}

async function main() {
  const flaws = [];
  const notes = [];
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => flaws.push(`PAGEERROR: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') flaws.push(`CONSOLE: ${msg.text()}`);
  });

  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.waitForSelector('.gg-app');

  // 1) Auto-select on load
  const selectedOnLoad = await page.locator('.gg-piece.selected').count();
  if (selectedOnLoad !== 1) flaws.push(`Auto-select missing on load (selected=${selectedOnLoad})`);
  else notes.push('Auto-select on load OK');

  // 2) Can place without clicking tray
  const placed = await placeSomewhere(page);
  if (!placed) flaws.push('Could not place with auto-selected piece');
  else notes.push('Place without tray click OK');

  // 3) Gravity phase + WASD
  if ((await page.locator('.gg-app').getAttribute('data-phase')) === 'choosingGravity') {
    await page.keyboard.press('KeyD');
    await waitPlacing(page).catch(() => flaws.push('Did not return to placing after D'));
    notes.push('WASD gravity OK');
  }

  // 4) Blocks visible after place+gravity (should have some unless cleared)
  const blocksAfter = await page.locator('.gg-board .gg-block').count();
  notes.push(`Blocks on board after first turn: ${blocksAfter}`);

  // 5) Gap hover flicker: move slowly across board, count hover clears
  await page.locator('.gg-piece').first().click().catch(() => {});
  let ghostFrames = 0;
  let emptyFrames = 0;
  const board = page.locator('.gg-board');
  const box = await board.boundingBox();
  if (box) {
    for (let x = 20; x < box.width - 20; x += 8) {
      await page.mouse.move(box.x + x, box.y + box.height / 2);
      await page.waitForTimeout(15);
      const g = await page.locator('.gg-ghost').count();
      if (g > 0) ghostFrames++;
      else emptyFrames++;
    }
    const ratio = emptyFrames / (ghostFrames + emptyFrames || 1);
    notes.push(`Hover scan: ghost=${ghostFrames} empty=${emptyFrames} emptyRatio=${ratio.toFixed(2)}`);
    if (ratio > 0.25) flaws.push(`Preview drops in cell gaps (emptyRatio=${ratio.toFixed(2)})`);
  }

  // 6) Invalid placement feedback: fill almost, try bad place
  // Open debug, random fill, try place
  await page.locator('.gg-debug-toggle').click();
  await page.getByRole('button', { name: 'Random fill' }).click();
  await page.waitForTimeout(100);
  await waitPlacing(page);
  // click a piece then many cells - if stay placing with no toast, silent fail
  const phaseBefore = await page.locator('.gg-app').getAttribute('data-phase');
  if (phaseBefore === 'placing') {
    let sawReject = false;
    const boardBox = await page.locator('.gg-board').boundingBox();
    if (boardBox) {
      for (let i = 0; i < 40; i++) {
        const r = Math.floor(i / 20);
        const c = i % 20;
        const x = boardBox.x + 8 + c * 26 + 12;
        const y = boardBox.y + 8 + r * 26 + 12;
        await page.mouse.click(x, y);
        await page.waitForTimeout(30);
        if ((await page.locator('.gg-reject-hint').count()) > 0) {
          sawReject = true;
          break;
        }
        if ((await page.locator('.gg-app').getAttribute('data-phase')) !== 'placing') break;
      }
    }
    if (sawReject) notes.push('Invalid placement shows CAN\'T PLACE HERE');
    else notes.push('Invalid placement feedback not observed (board may have been open)');
  }

  // 7) Play 15 turns, watch for stuck phases / empty tray / JS errors
  await page.getByRole('button', { name: 'Empty' }).click();
  await page.getByRole('button', { name: 'Reset board' }).click();
  // restart clean
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  if ((await page.locator('.gg-overlay-title').count()) > 0) {
    const t = await page.locator('.gg-overlay-title').textContent();
    if (t?.includes('PAUSED')) await page.getByRole('button', { name: 'RESTART' }).click();
  }

  await page.reload({ waitUntil: 'networkidle' });
  let turns = 0;
  for (let t = 0; t < 15; t++) {
    await waitPlacing(page).catch(() => {
      flaws.push(`Stuck before turn ${t + 1}, phase=${''}`);
    });
    const phase = await page.locator('.gg-app').getAttribute('data-phase');
    if (phase === 'gameOver') {
      notes.push(`Game over at turn ${t}`);
      break;
    }
    const ok = await placeSomewhere(page);
    if (!ok) {
      flaws.push(`Failed to place on turn ${t + 1} (may be soft-lock UX)`);
      break;
    }
    await page.keyboard.press(['KeyW', 'KeyA', 'KeyS', 'KeyD'][t % 4]);
    try {
      await page.waitForFunction(
        () => {
          const p = document.querySelector('.gg-app')?.getAttribute('data-phase');
          return p === 'placing' || p === 'gameOver';
        },
        { timeout: 12000 },
      );
      turns++;
    } catch {
      flaws.push(`Stuck after gravity on turn ${t + 1}`);
      break;
    }
  }
  notes.push(`Completed turns: ${turns}`);

  // 8) Auto-select placeable? After random awkward board
  await page.locator('.gg-debug-toggle').click().catch(() => {});
  if ((await page.locator('.gg-debug-body').count()) === 0) {
    await page.locator('.gg-debug-toggle').click();
  }
  await page.getByRole('button', { name: 'hard' }).click();
  await page.getByRole('button', { name: 'Random fill' }).click();
  await page.waitForTimeout(100);
  const selectedHard = await page.locator('.gg-piece.selected').count();
  // Try place - if selected can't place but others can, soft lock UX
  const canPlaceSelected = await placeSomewhere(page);
  if (!canPlaceSelected) {
    // try other pieces
    const count = await page.locator('.gg-piece:not(.dimmed)').count();
    let otherWorks = false;
    for (let i = 0; i < count; i++) {
      await page.locator('.gg-piece:not(.dimmed)').nth(i).click();
      if (await placeSomewhere(page)) {
        otherWorks = true;
        break;
      }
    }
    if (otherWorks) {
      flaws.push('Auto-selected piece unplaceable while another piece fits');
    } else {
      notes.push('No placements after hard+random (possible real game over)');
    }
  } else {
    notes.push('Selected piece placeable after hard+random');
    await page.keyboard.press('KeyS');
    await waitPlacing(page).catch(() => {});
  }

  await page.screenshot({ path: 'qa-flaws.png', fullPage: true });

  console.log('\n=== NOTES ===');
  notes.forEach((n) => console.log(' ·', n));
  console.log('\n=== FLAWS ===');
  if (!flaws.length) console.log(' (none logged)');
  flaws.forEach((f) => console.log(' !', f));
  console.log('');

  await browser.close();
  process.exit(flaws.length ? 1 : 0);
}

main();
