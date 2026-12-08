import { expect, test } from '@playwright/test';

test('duplicate menus and dialogs stay independent with pointer and keyboard input', async ({ page }) => {
    await page.goto('/docs/rule-scope.html');
    const first = page.getByRole('button', { name: 'Show first menu' });
    const second = page.getByRole('button', { name: 'Show second menu' });
    const panels = page.getByText('Menu content', { exact: true });
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('aria-expanded', 'true');
    await expect(panels.first()).toBeVisible();
    await expect(panels.last()).toBeHidden();
    await second.click();
    await first.click();
    await expect(panels.first()).toBeHidden();
    await expect(panels.last()).toBeVisible();

    const opener = page.getByRole('button', { name: 'Open second dialog' });
    await opener.click();
    await expect(page.getByRole('dialog', { name: 'Open second dialog' })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Open first dialog', includeHidden: true })).toBeHidden();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('a restarted sequence cancels its previous hide stage', async ({ page }) => {
    await page.goto('/docs/rule-sequence.html');
    await page.waitForFunction(() => document.querySelector('#result')?.hidden);
    const notice = page.locator('#result');
    const firstStage = page.getByRole('button', { name: 'Show temporary notice' });
    await firstStage.evaluate(button => {
        button.setAttribute('data-fx', 'click: show, fade-in(50ms) | wait(200ms) | hide -> #result');
    });
    const passedOldDeadline = await firstStage.evaluate(async button => {
        const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
        button.click();
        await pause(125);
        button.click();
        await pause(165);
        return !document.querySelector('#result').hidden;
    });
    expect(passedOldDeadline).toBe(true);
    await expect(notice).toBeHidden();
});

test('reduced motion keeps visibility changes and final opacity', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/docs/effect-fade-out.html');
    const motion = page.locator('#motion');
    await page.getByRole('button', { name: 'Play fade-out' }).click();
    await expect(motion).toHaveCSS('opacity', '0');
    await page.getByRole('button', { name: 'Restore opacity' }).click();
    await expect(motion).toHaveCSS('opacity', '1');
});

test('the documented form submits real browser multipart fields and binds validation and success', async ({ page }) => {
    const requests = [];
    let release;
    const firstResponse = new Promise(resolve => { release = resolve; });
    await page.route('**/api/profile', async route => {
        requests.push({ method: route.request().method(), body: route.request().postData() });
        if (requests.length === 1) {
            await firstResponse;
            await route.fulfill({ status: 422, json: { errors: { name: 'Already taken' } } });
        } else {
            await route.fulfill({ status: 200, json: { name: 'Yazan' } });
        }
    });

    await page.goto('/docs/action-submit-json.html');
    await page.evaluate(() => {
        const template = document.createElement('template');
        template.innerHTML = document.querySelector('#example-1').textContent;
        document.querySelector('main').append(template.content);
    });
    const name = page.getByRole('textbox', { name: 'Display name' });
    const submit = page.getByRole('button', { name: 'Save profile' });
    await name.fill('Used name');
    await submit.click();
    try {
        await expect(submit).toBeDisabled();
    } finally {
        release();
    }
    await expect(page.getByText('Already taken')).toBeVisible();
    await name.fill('Yazan');
    await submit.click();
    await expect(page.getByText('Profile saved.', { exact: true })).toBeVisible();
    expect(requests.map(request => request.method)).toEqual(['POST', 'POST']);
    expect(requests[0].body).toContain('name="name"');
    expect(requests[0].body).toContain('Used name');
    expect(requests[1].body).toContain('Yazan');
});
