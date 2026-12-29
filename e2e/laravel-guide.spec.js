import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const guide = await readFile(new URL('../docs/laravel.md', import.meta.url), 'utf8');
const blade = guide.match(/<!-- laravel-profile-view -->\s*```blade\n([\s\S]*?)\n```/)[1];
const rendered = blade
    // Blade removes its comments before the HTML reaches the browser.
    .replace(/\{\{--[\s\S]*?--\}\}/g, '')
    .replace("@vite('resources/js/app.js')", '<script type="module" src="/src/auto.js"></script>')
    .replace(/@if \(session\('status'\)\)[\s\S]*?@endif/, '')
    .replace("{{ route('dom-effects.profile.update') }}", '/dom-effects-profile')
    .replace('@csrf', '<input type="hidden" name="_token" value="example-csrf-token">')
    .replace("{{ old('name', $user->name) }}", 'Original')
    .replace("{{ $errors->first('name') }}", '');

test('Laravel guide is discoverable and its rendered form responds to keyboard submission and JSON errors', async ({ page }) => {
    await page.goto('/docs/');
    await page.getByRole('link', { name: 'Laravel + Blade', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'DOM Effects with Laravel Blade and Vite' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Create the Blade view' })).toBeVisible();

    let posts = 0;
    await page.route('**/dom-effects-profile', async route => {
        if (route.request().method() === 'GET') {
            return route.fulfill({ contentType: 'text/html', body: rendered });
        }

        posts++;
        const body = route.request().postData();
        expect(route.request().headers().accept).toBe('application/json');
        expect(body).toContain('example-csrf-token');
        expect(body).toContain(posts === 1 ? 'Original' : 'Updated');
        if (posts === 1) {
            return route.fulfill({ status: 422, contentType: 'application/json', body: JSON.stringify({
                message: 'Invalid name.', errors: { name: ['Please enter a name.'] },
            }) });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ message: 'Profile saved.' }) });
    });

    await page.goto('/dom-effects-profile');
    const save = page.getByRole('button', { name: 'Save' });
    await save.focus();
    await save.press('Enter');
    await expect(page.locator('#name-error')).toHaveText('Please enter a name.');
    await expect(save).toBeEnabled();
    await expect(page.getByText('Profile saved.', { exact: true })).toBeHidden();

    await page.getByLabel('Display name').fill('Updated');
    await save.click();
    await expect(page.getByText('Profile saved.', { exact: true })).toBeVisible();
    await expect(page.locator('#name-error')).toBeEmpty();
    await expect(save).toBeEnabled();
    expect(posts).toBe(2);
    expect(page.url()).toMatch(/\/dom-effects-profile$/);
});

test.describe('native form fallback', () => {
    test.use({ javaScriptEnabled: false });

    test('the standard POST works without the DOM Effects module', async ({ page }) => {
        let saved = false;
        await page.route('**/dom-effects-profile', async route => {
            if (route.request().method() === 'POST') {
                const data = new URLSearchParams(route.request().postData());
                expect(data.get('_token')).toBe('example-csrf-token');
                expect(data.get('name')).toBe('Updated');
                saved = true;
                // Mock the resulting server-rendered confirmation; this does
                // not test Laravel's own redirect or session implementation.
                const confirmation = rendered.replace('<h1>Edit profile</h1>',
                    '<h1>Edit profile</h1><p role="status">Profile saved.</p>');
                return route.fulfill({ contentType: 'text/html', body: confirmation });
            }
            return route.fulfill({ contentType: 'text/html', body: rendered });
        });

        await page.goto('/dom-effects-profile');
        await page.getByLabel('Display name').fill('Updated');
        await page.getByRole('button', { name: 'Save' }).click();
        await expect(page.getByText('Profile saved.', { exact: true }).filter({ visible: true })).toBeVisible();
        expect(saved).toBe(true);
    });
});
