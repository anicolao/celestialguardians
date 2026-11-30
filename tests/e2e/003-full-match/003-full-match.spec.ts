import { activate } from '../helpers/input';
import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { TestStepHelper } from '../helpers/test-step-helper';
// Keep action/network traces; thousands of redundant full DOM captures obscure failures and slow this endurance case.
test.use({
  trace: { mode: 'retain-on-failure', snapshots: false, screenshots: false, sources: true },
});
test('four anonymous humans play all four hands through the table controls', async ({
  browser,
}, testInfo) => {
  test.setTimeout(900000);
  const contexts: BrowserContext[] = [],
    pages: Page[] = [],
    errors: string[] = [];
  for (let i = 0; i < 4; i++) {
    const c = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      locale: 'en-CA',
      timezoneId: 'America/Toronto',
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    });
    contexts.push(c);
    const p = await c.newPage();
    p.on('pageerror', (e) => errors.push(e.message));
    pages.push(p);
  }
  const code = 'E2E00003',
    tester = new TestStepHelper(pages[0], testInfo);
  tester.setMetadata(
    'Complete four-hand multiplayer match',
    'Four independent human seats create a table and use only production UI controls to play, settle, rotate winds, and reload final standings. Seeds are fixed through the browser entropy fixture.',
  );
  try {
    await pages[0].addInitScript(() => {
      let n = 0;
      crypto.randomUUID = () => `12345678-1234-4321-8123-${String(++n).padStart(12, '0')}`;
    });
    await pages[0].goto(`http://127.0.0.1:5199/play/?table=${code}&launch=create&name=Azure`, {
      waitUntil: 'domcontentloaded',
    });
    await expect(pages[0].getByTestId('seat-count')).toHaveText('1 / 4');
    for (let i = 1; i < 4; i++) {
      await pages[i].goto(
        `http://127.0.0.1:5199/play/?table=${code}&launch=join&name=${['Azure', 'Flame', 'Tiger', 'Tortoise'][i]}`,
        { waitUntil: 'domcontentloaded' },
      );
      await expect(pages[i].getByTestId('seat-count')).toHaveText(`${i + 1} / 4`);
    }
    await activate(pages[0].getByRole('button', { name: 'Deal', exact: true }));
    const seen = new Set<number>();
    let steps = 0;
    while (true) {
      if (++steps > 2500) throw Error('Match did not finish within the legal action budget.');
      const snapshots = await Promise.all(
        pages.map((p) =>
          p.evaluate(() => ({
            openingDone: [...document.querySelectorAll('button')].some(
              (b) => b.textContent?.trim() === 'Waiting for other players',
            ),
            busy: document.querySelector('.game-surface')?.getAttribute('aria-busy') === 'true',
            final: [...document.querySelectorAll('h1')].some(
              (h) => h.textContent?.trim() === 'Under four skies.',
            ),
            hand: document.querySelector('[data-testid="hand-number"]')?.textContent,
            phase: document.querySelector('[data-testid="phase"]')?.textContent?.split(' · ')[0],
            buttons: [...document.querySelectorAll<HTMLButtonElement>('button')]
              .filter((b) => !b.disabled)
              .map((b) => ({
                text: b.textContent?.trim() ?? '',
                mystic: b.classList.contains('mystic-card'),
              })),
          })),
        ),
      );
      if (snapshots[0].final) break;
      if (steps % 100 === 0)
        console.log(
          `Match progress: ${steps} UI batches; hand ${snapshots[0].hand}; ${snapshots[0].phase}`,
        );
      snapshots.forEach((s) => {
        if (s.hand) seen.add(Number(s.hand));
      });
      const jobs: (() => Promise<unknown>)[] = [];
      for (let i = 0; i < 4; i++) {
        const p = pages[i],
          snapshot = snapshots[i],
          texts = snapshot.buttons.map((b) => b.text);
        if (snapshot.busy) continue;
        if (snapshot.buttons.some((b) => b.mystic)) {
          jobs.push(() => activate(p.locator('button.mystic-card:enabled').first()));
          continue;
        }
        if (texts.includes('Continue')) {
          jobs.push(() => activate(p.getByRole('button', { name: 'Continue', exact: true })));
          continue;
        }
        if (snapshot.phase === 'opening' && !snapshot.openingDone) {
          jobs.push(() =>
            (async () => {
              for (const tile of (await p.getByTestId('your-hand').getByRole('button').all()).slice(
                0,
                3,
              ))
                await activate(tile);
              await activate(p.getByRole('button', { name: 'Commit three tiles', exact: true }));
            })(),
          );
          continue;
        }
        const win = snapshot.buttons.find((b) => b.text.startsWith('Mahjong'));
        if (win) {
          jobs.push(() => activate(p.getByRole('button', { name: win.text, exact: true })));
          continue;
        }
        if (texts.includes('Pass')) {
          jobs.push(() => activate(p.getByRole('button', { name: 'Pass', exact: true })));
          continue;
        }
        if (texts.includes('Draw')) {
          jobs.push(() => activate(p.getByRole('button', { name: 'Draw', exact: true })));
          continue;
        }
        if (
          snapshot.phase === 'draw-choice' &&
          (await p.locator('.game-actions .tiles button').count())
        ) {
          jobs.push(() =>
            (async () => {
              await activate(p.locator('.game-actions .tiles button').first());
              await activate(p.getByRole('button', { name: 'Confirm tile choice', exact: true }));
            })(),
          );
          continue;
        }
        if (snapshot.phase === 'discard' && texts.includes('Discard selected tile')) {
          jobs.push(() =>
            activate(p.getByRole('button', { name: 'Discard selected tile', exact: true })),
          );
          continue;
        }
        if (
          snapshot.phase === 'discard' &&
          (await p.getByRole('button', { name: 'Discard selected tile', exact: true }).count())
        ) {
          jobs.push(() =>
            (async () => {
              await activate(p.getByTestId('your-hand').getByRole('button').first());
              await activate(p.getByRole('button', { name: 'Discard selected tile', exact: true }));
            })(),
          );
          continue;
        }
        if (texts.includes('Skip exchange'))
          jobs.push(() => activate(p.getByRole('button', { name: 'Skip exchange', exact: true })));
      }
      if (jobs.length) {
        for (const job of jobs) {
          await job();
          // A gesture returns before its async commit. Wait for all four views to
          // acknowledge that event before deciding the next legal gesture.
          await expect
            .poll(
              async () => {
                const views = await Promise.all(
                  pages.map((p) =>
                    p.evaluate(() => ({
                      busy: document.querySelector('.game-surface')?.getAttribute('aria-busy'),
                      revision: document.querySelector('[data-testid="phase"]')?.textContent,
                    })),
                  ),
                );
                return views.every((v) => v.busy === 'false' && v.revision === views[0].revision);
              },
              { intervals: [10, 20, 50] },
            )
            .toBe(true);
        }
      } else
        await expect
          .poll(async () =>
            Promise.any(
              pages.map(async (p) => {
                if (
                  (await p
                    .getByRole('heading', { name: 'Under four skies.', exact: true })
                    .count()) ||
                  (await p
                    .locator(
                      'button.mystic-card:enabled,.game-surface[aria-busy=false] .game-actions button,.results button:enabled',
                    )
                    .count())
                )
                  return true;
                throw Error('Waiting');
              }),
            ).catch(() => false),
          )
          .toBe(true);
    }
    expect([...seen].sort()).toEqual([1, 2, 3, 4]);
    await tester.step('final-standings', {
      description: 'Four hands settle into a complete match.',
      verifications: [
        {
          spec: 'The final ledger has four hands',
          check: () => expect(pages[0].locator('.results details')).toHaveCount(4),
        },
        { spec: 'No browser exceptions', check: async () => expect(errors).toEqual([]) },
      ],
    });
    await pages[0].reload();
    await tester.step('reloaded-results', {
      description: 'Committed results survive a reload.',
      verifications: [
        {
          spec: 'The completed match is restored',
          check: () =>
            expect(pages[0].getByRole('heading', { name: 'Under four skies.' })).toBeVisible(),
        },
      ],
    });
  } catch (error) {
    await Promise.all(
      pages.map(async (p, i) => {
        if (!p.isClosed())
          await testInfo.attach(`seat-${i}-last-dom`, {
            body: await p.content(),
            contentType: 'text/html',
          });
      }),
    );
    throw error;
  } finally {
    tester.generateDocs();
    await Promise.all(contexts.map((c) => c.close()));
  }
});
