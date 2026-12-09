import { expect, test } from '@playwright/test';

test('launches the signal and shows the exact scoped rule in the source panel', async ({ page }) => {
    await page.goto('/demo/');
    const console = page.locator('.signal-console');
    await expect(console.getByText('Standby', { exact: true })).toBeVisible();

    const launch = console.getByRole('button', { name: 'Launch signal' });
    await launch.focus();
    await page.keyboard.press('Enter');
    await expect(console.getByText('Transmitting', { exact: true })).toBeVisible();
    await expect(console.locator('.stage-current')).toContainText('animate(scale');
    await expect(console.getByText('Signal received', { exact: true })).toBeVisible();
    await expect(console.locator('.radar-beacon')).toHaveClass(/connected/);
    await expect(console.locator('.stage-current')).toContainText('set-state(phase,received)');
    await launch.click();
    await expect(console.getByText('Signal received', { exact: true })).toBeVisible();

    const source = page.locator('.signal-box .example-source');
    await source.locator('summary').click();
    await expect(source.locator('code')).toContainText('The receiver owns the sequence.');
    await expect(source.locator('code')).toContainText('data-fx="click: emit(lab:launch)"');
});

test('all six examples respond on a narrow viewport with reduced motion', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 820 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const warnings = [];
    page.on('pageerror', error => warnings.push(error.message));
    page.on('console', message => {
        if (message.type() === 'warning' && message.text().includes('[DOM Effects]')) warnings.push(message.text());
    });
    await page.goto('/demo/#examples');

    await page.getByRole('button', { name: 'Increase count' }).click();
    await expect(page.locator('output[aria-label="Counter"]')).toHaveText('4');
    await expect(page.locator('output[aria-label="Mirrored count"]')).toHaveText('4');

    await page.getByRole('button', { name: 'Spectrum' }).click();
    await expect(page.getByRole('button', { name: 'Spectrum' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Light spectrum', { exact: true })).toBeVisible();
    await expect(page.getByText('Star field', { exact: true })).toBeHidden();

    await page.getByRole('button', { name: 'Show notification' }).click();
    const notice = page.locator('#sequence').getByRole('status');
    await expect(notice).toBeVisible();
    await expect(notice).toBeHidden();

    await page.getByRole('textbox', { name: 'Your name' }).fill('Aurora Station');
    await expect(page.locator('.crew-pass output')).toHaveText('Aurora Station');

    await page.getByRole('button', { name: 'Load report' }).click();
    await expect(page.getByText('An aurora lights up the outer rim.', { exact: true })).toBeVisible();

    const hatch = page.getByRole('button', { name: 'Open dialog' });
    await hatch.click();
    await expect(page.getByRole('dialog', { name: 'View from the station' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(hatch).toBeFocused();

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    expect(warnings).toEqual([]);
});
