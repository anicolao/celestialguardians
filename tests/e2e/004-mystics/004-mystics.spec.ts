import { activate } from '../helpers/input';
import { test, expect } from '@playwright/test';
import { MYSTICS, GUARDIANS } from '../../../src/lib/variant/catalogue';
import { TestStepHelper } from '../helpers/test-step-helper';

// Focused component/engine coverage complements the emulator-backed full-match suite.
for (let mystic = 0; mystic < 12; mystic++)
  test(`${MYSTICS[mystic][0]} production controls resolve its local fixture`, async ({
    page,
  }, testInfo) => {
    const tester = new TestStepHelper(page, testInfo);
    tester.setMetadata(
      `${MYSTICS[mystic][0]} interaction`,
      'An explicit local fixture exercises the production table and pure engine. This scenario is not a Firestore multiplayer test.',
    );
    try {
      await page.goto(`/lab/?mystic=${mystic}&rule=3`, { waitUntil: 'domcontentloaded' });
      if (mystic === 10) {
        await activate(page.getByRole('button', { name: 'Draw', exact: true }));
        await activate(page.getByTestId('your-hand').getByRole('button').first());
        await activate(page.getByRole('button', { name: 'Discard with Swift Wind', exact: true }));
      } else if (mystic === 11)
        await activate(page.getByRole('button', { name: /^Mahjong · Illusion/ }).first());
      else {
        await activate(
          page.getByRole('button', { name: `Use ${MYSTICS[mystic][0]}`, exact: true }),
        );
        if ([0, 1, 4, 5].includes(mystic)) {
          if (mystic === 0)
            for (const tile of await page.locator('.game-actions .tiles button').all())
              await activate(tile);
          else if (mystic === 1)
            await activate(page.locator('.game-actions .tiles button').first());
          else
            for (const tile of (
              await page.getByTestId('your-hand').getByRole('button').all()
            ).slice(0, mystic === 4 ? 2 : 1))
              await activate(tile);
          await activate(page.getByRole('button', { name: 'Confirm tile choice', exact: true }));
        } else {
          if (mystic === 2)
            await activate(page.getByTestId('discard-pool').getByRole('button').first());
          if (mystic === 3 || mystic === 6)
            for (const tile of (
              await page.getByTestId('your-hand').getByRole('button').all()
            ).slice(0, mystic === 6 ? 3 : 2))
              await activate(tile);
          if (mystic === 6) {
            for (const tile of await page.getByTestId('discard-pool').getByRole('button').all())
              await activate(tile);
            await activate(page.locator('.power-choice .actions button').first());
          }
          if (mystic === 7)
            await activate(
              page.getByRole('button', { name: 'Select exposed pung 1', exact: true }),
            );
          if (mystic === 8) {
            const hand = page.getByTestId('your-hand').getByRole('button');
            await activate(hand.last());
            await activate(hand.nth(0));
            await activate(hand.nth(1));
            const pool = page.getByTestId('discard-pool').getByRole('button');
            await activate(pool.nth(5));
            await activate(pool.nth(6));
          }
          if (mystic === 9) await page.getByLabel('Tile to find').selectOption('26');
          await expect(
            page.getByRole('button', { name: 'Confirm power', exact: true }),
          ).toBeEnabled();
          await activate(page.getByRole('button', { name: 'Confirm power', exact: true }));
        }
      }
      await tester.step(`mystic-${mystic}`, {
        description: `${MYSTICS[mystic][0]} commits through the production controls.`,
        verifications: [
          { spec: 'No UI error', check: () => expect(page.getByRole('alert')).toHaveCount(0) },
          {
            spec: 'Activation is recorded',
            check: async () => {
              if (mystic === 11)
                await expect(page.getByRole('heading', { name: 'Azure wins.' })).toBeVisible();
              else await expect(page.locator('.mystic-summary')).toContainText('Used');
            },
          },
        ],
      });
    } finally {
      tester.generateDocs();
    }
  });
for (let rule = 0; rule < 16; rule++)
  test(`guardian ${rule}: active rule visible with legal drawing controls`, async ({ page }) => {
    await page.goto(`/lab/?mystic=0&rule=${rule}`, { waitUntil: 'domcontentloaded' });
    const g = GUARDIANS[Math.floor(rule / 4)];
    await expect(page.locator('.guardian-banner')).toContainText(g.rules[rule % 4][0]);
    await activate(page.getByRole('button', { name: 'Draw', exact: true }));
    if (rule === 0) {
      await activate(page.locator('.game-actions .tiles button').first());
      await activate(page.getByRole('button', { name: 'Confirm tile choice', exact: true }));
    }
    await expect(
      page.getByRole('button', { name: 'Discard selected tile', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
