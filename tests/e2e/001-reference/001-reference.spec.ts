import { activate } from '../helpers/input';
import { test, expect } from '@playwright/test';
import { TestStepHelper } from '../helpers/test-step-helper';

test('catalogue, builder and responsive tile gallery', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const tester = new TestStepHelper(page, testInfo);
  tester.setMetadata(
    'Scoring and tile reference',
    'Browse all 81 patterns, score a canonical hand, and inspect tiles at phone width.',
  );
  try {
    await page.goto('/reference/', { waitUntil: 'domcontentloaded' });
    await tester.step('catalogue', {
      description: 'All 81 patterns are discoverable.',
      fullPage: false,
      verifications: [
        {
          spec: '81 scoring patterns are present',
          check: () => expect(page.getByTestId('pattern')).toHaveCount(81),
        },
      ],
    });
    await page.getByRole('searchbox', { name: 'Search patterns' }).fill('dragon');
    await expect(page.getByTestId('pattern-count')).not.toHaveText('81 / 81 patterns');
    await page.goto('/builder/', { waitUntil: 'domcontentloaded' });
    await activate(page.getByRole('button', { name: 'Nine Gates example' }));
    await tester.step('nine-gates', {
      description: 'The shared scorer explains Nine Gates.',
      verifications: [
        {
          spec: 'A legal hand is identified',
          check: () => expect(page.getByRole('heading', { name: 'Legal Mahjong' })).toBeVisible(),
        },
        {
          spec: 'Nine Gates is awarded',
          check: () => expect(page.locator('.score-result')).toContainText('Nine Gates'),
        },
      ],
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/gallery/', { waitUntil: 'domcontentloaded' });
    await tester.step('mobile-tiles', {
      description: 'All faces remain visible on a phone.',
      verifications: [
        {
          spec: '42 tile faces are labelled',
          check: () => expect(page.locator('figure [role=img]')).toHaveCount(42),
        },
        {
          spec: 'No horizontal page overflow',
          check: async () =>
            expect(
              await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
            ).toBe(true),
        },
        { spec: 'No browser exceptions', check: async () => expect(errors).toEqual([]) },
      ],
    });
  } finally {
    tester.generateDocs();
  }
});
