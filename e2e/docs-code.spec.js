import { expect, test } from '@playwright/test';

test('reference code has readable grammar, distinct language colors, and no horizontal page overflow', async ({ page }) => {
    for (const width of [1366, 390]) {
        await page.setViewportSize({ width, height: 850 });
        await page.goto('/docs/reference.html');
        const fx = page.locator('.doc-snippet').filter({ has: page.locator('code.language-fx') }).first();
        await expect(fx.locator('.snippet-toolbar span')).toHaveText('DOM Effects');
        const html = page.locator('code.language-xml').filter({ hasText: 'Show notice' }).first();
        await expect(html.locator('.hljs-fx-attribute-value .hljs-built_in').first()).toBeVisible();
        const palette = await html.evaluate(el => {
            const style = selector => getComputedStyle(el.querySelector(selector)).color;
            return [style('.hljs-name'), style('.hljs-attr'), style('.hljs-built_in'), style('.hljs-number')];
        });
        expect(new Set(palette).size).toBe(4);
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
        await expect(fx.getByRole('button', { name: 'Copy code' })).toBeVisible();
    }
});

test('Laravel code fences identify PHP, Blade, JSON and JavaScript while keeping the Blade source', async ({ page }) => {
    await page.goto('/docs/laravel.html');
    await expect(page.locator('code.language-php .hljs-keyword').first()).toBeVisible();
    const blade = page.locator('code.language-blade');
    await expect(blade.locator('.hljs-keyword').filter({ hasText: '@csrf' })).toBeVisible();
    await expect(blade.locator('.hljs-comment').filter({ hasText: 'CSRF field' })).toBeVisible();
    await expect(page.locator('code.language-php .hljs-comment').filter({ hasText: 'Validate on the server' })).toBeVisible();
    await expect(blade).toContainText('{{ $errors->first(\'name\') }}');
    await expect(blade.locator('.hljs-fx-attribute-value .hljs-built_in').first()).toBeVisible();
    await expect(page.locator('code.language-javascript').first()).toBeVisible();
    await page.goto('/docs/forms.html');
    await expect(page.locator('code.language-json .hljs-attr').first()).toBeVisible();
});

test('copying highlighted markup preserves the exact source, not the highlighting', async ({ page }) => {
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
            configurable: true,
            value: { writeText: async value => { window.copiedSource = value; } },
        });
    });
    await page.goto('/docs/reference.html');
    const block = page.locator('.doc-snippet').filter({ has: page.locator('code.language-xml', { hasText: 'Show notice' }) }).first();
    const source = await block.locator('code').textContent();
    expect(source).toContain('<!-- Click starts parallel');
    // Capture the transient acknowledgement even if a slow CI worker checks it after reset.
    await block.locator('.copy-code').evaluate(button => {
        window.copyAcknowledged = false;
        const observer = new MutationObserver(() => {
            if (button.textContent === 'Copied') {
                window.copyAcknowledged = true;
                observer.disconnect();
            }
        });
        observer.observe(button, { childList: true, characterData: true, subtree: true });
    });
    await block.getByRole('button', { name: 'Copy code' }).click();
    await expect.poll(() => page.evaluate(() => window.copiedSource)).toBe(source);
    await expect.poll(() => page.evaluate(() => window.copyAcknowledged)).toBe(true);
});
