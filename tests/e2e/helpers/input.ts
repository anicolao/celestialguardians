import { expect, type Locator } from '@playwright/test';
/** macOS's bundled WebKit misroutes native mouse coordinates; exercise real keyboard activation there. */
export async function activate(locator: Locator) {
  await locator.page().bringToFront();
  await expect(locator.page().getByTestId('app-content')).toHaveAttribute('data-hydrated', 'true');
  const webkit = locator.page().context().browser()?.browserType().name() === 'webkit';
  if (process.platform === 'darwin' && webkit) {
    await expect(locator).toBeEnabled();
    await locator.focus();
    await locator.press('Enter');
  } else await locator.click();
}
