import { activate } from '../helpers/input';
import { test, expect, type BrowserContext } from '@playwright/test';
import { TestStepHelper } from '../helpers/test-step-helper';
test('Gameroom guests can arrive before the host and retain separate anonymous seats', async ({
  browser,
}, testInfo) => {
  const code = `${({ chromium: 'E', firefox: 'F', webkit: 'A' } as Record<string, string>)[testInfo.project.name]}2E00002`,
    contexts: BrowserContext[] = [];
  const pages = await Promise.all(
    [0, 1, 2, 3].map(async () => {
      const c = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        locale: 'en-CA',
        timezoneId: 'America/Toronto',
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      });
      contexts.push(c);
      return c.newPage();
    }),
  );
  const tester = new TestStepHelper(pages[0], testInfo);
  tester.setMetadata(
    'Gameroom launch',
    'Four independent anonymous browser contexts join one exact table, including guests arriving first and duplicate display names.',
  );
  try {
    await Promise.all(
      pages.slice(1).map((p) =>
        p.goto(`http://127.0.0.1:5199/play/?table=${code}&launch=join&name=Same`, {
          waitUntil: 'domcontentloaded',
        }),
      ),
    );
    await expect(pages[1].getByRole('heading', { name: 'Waiting for your host.' })).toBeVisible();
    await pages[0].bringToFront();
    await pages[0].goto(`http://127.0.0.1:5199/play/?table=${code}&launch=create&name=Azure`, {
      waitUntil: 'domcontentloaded',
    });
    await Promise.all(pages.map((p) => expect(p.getByTestId('seat-count')).toHaveText('4 / 4')));
    await tester.step('four-seats', {
      description: 'Concurrent arrivals occupy four distinct seats.',
      verifications: [
        {
          spec: 'The host can deal',
          check: () =>
            expect(pages[0].getByRole('button', { name: 'Deal', exact: true })).toBeEnabled(),
        },
        {
          spec: 'Same-name players are separate seats',
          check: () =>
            expect(pages[0].locator('.seat strong').filter({ hasText: 'Same' })).toHaveCount(3),
        },
      ],
    });
    await pages[1].reload();
    await expect(pages[1].getByTestId('seat-count')).toHaveText('4 / 4');
    await tester.step('reloaded-seat', {
      description: 'Reload preserves the original anonymous seat.',
      verifications: [
        {
          spec: 'No fifth seat is created',
          check: () => expect(pages[0].getByTestId('seat-count')).toHaveText('4 / 4'),
        },
      ],
    });
  } finally {
    tester.generateDocs();
    await Promise.all(contexts.map((c) => c.close()));
  }
});
