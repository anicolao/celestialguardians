import { expect, type Locator } from '@playwright/test';
/** macOS's bundled WebKit misroutes native mouse coordinates; exercise real keyboard activation there. */
export async function activate(locator: Locator) {
  await locator.page().bringToFront();
  const webkit = locator.page().context().browser()?.browserType().name() === 'webkit';
  if (process.platform === 'darwin' && webkit) {
    await expect(locator).toBeEnabled();
    await locator.focus();
    await locator.press('Enter');
  } else await locator.click();
}
