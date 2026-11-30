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
      await page.goto(`/lab/?mystic=${mystic}&rule=3`);
      if (mystic === 10) {
        await page.getByRole('button', { name: 'Draw', exact: true }).click();
        await page.getByTestId('your-hand').getByRole('button').first().click();
        await page.getByRole('button', { name: 'Discard with Swift Wind', exact: true }).click();
      } else if (mystic === 11)
        await page
          .getByRole('button', { name: /^Mahjong · Illusion/ })
          .first()
          .click();
      else {
        await page.getByRole('button', { name: `Use ${MYSTICS[mystic][0]}`, exact: true }).click();
        if ([0, 1, 4, 5].includes(mystic)) {
          if (mystic === 0)
            for (const tile of await page.locator('.game-actions .tiles button').all())
              await tile.click();
          else if (mystic === 1) await page.locator('.game-actions .tiles button').first().click();
          else
            for (const tile of (
              await page.getByTestId('your-hand').getByRole('button').all()
            ).slice(0, mystic === 4 ? 2 : 1))
              await tile.click();
          await page.getByRole('button', { name: 'Confirm tile choice', exact: true }).click();
        } else {
          if (mystic === 2)
            await page.getByTestId('discard-pool').getByRole('button').first().click();
          if (mystic === 3 || mystic === 6)
            for (const tile of (
              await page.getByTestId('your-hand').getByRole('button').all()
            ).slice(0, mystic === 6 ? 3 : 2))
              await tile.click();
          if (mystic === 6) {
            for (const tile of await page.getByTestId('discard-pool').getByRole('button').all())
              await tile.click();
            await page.locator('.power-choice .actions button').first().click();
          }
          if (mystic === 7)
            await page.getByRole('button', { name: 'Select exposed pung 1', exact: true }).click();
          if (mystic === 8) {
            const hand = page.getByTestId('your-hand').getByRole('button');
            await hand.last().click();
            await hand.nth(0).click();
            await hand.nth(1).click();
            const pool = page.getByTestId('discard-pool').getByRole('button');
            await pool.nth(5).click();
            await pool.nth(6).click();
          }
          if (mystic === 9) await page.getByLabel('Tile to find').selectOption('26');
          await expect(
            page.getByRole('button', { name: 'Confirm power', exact: true }),
          ).toBeEnabled();
          await page.getByRole('button', { name: 'Confirm power', exact: true }).click();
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
    await page.goto(`/lab/?mystic=0&rule=${rule}`);
    const g = GUARDIANS[Math.floor(rule / 4)];
    await expect(page.locator('.guardian-banner')).toContainText(g.rules[rule % 4][0]);
    await page.getByRole('button', { name: 'Draw', exact: true }).click();
    if (rule === 0) {
      await page.locator('.game-actions .tiles button').first().click();
      await page.getByRole('button', { name: 'Confirm tile choice', exact: true }).click();
    }
    await expect(
      page.getByRole('button', { name: 'Discard selected tile', exact: true }),
    ).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
  });
