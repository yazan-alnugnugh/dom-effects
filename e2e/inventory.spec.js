import { expect, test } from '@playwright/test';

test('inventory combines keyed rows, computed results, and URL history', async ({ page }) => {
    await page.goto('/demo/#inventory');
    const widget = page.locator('#inventory');
    const rows = widget.locator('.inventory-row');
    await expect(rows).toHaveCount(4);
    await expect(widget.locator('.inventory-summary')).toContainText('Total $64');

    const note = rows.filter({ hasText: 'Camp lantern' }).getByRole('textbox', { name: 'Note' });
    await note.fill('Keep this note');
    await note.focus();
    const reload = widget.getByRole('button', { name: 'Reload in a new order' });
    await reload.evaluate(button => button.click());
    await expect(rows).toHaveCount(5);
    await expect(rows.first()).toContainText('Repair kit');
    await expect(note).toHaveValue('Keep this note');
    await expect(note).toBeFocused();

    const search = widget.getByRole('searchbox', { name: 'Search items' });
    await search.fill('lamp & bag');
    await expect(page).toHaveURL(/\?q=lamp\+%26\+bag#inventory$/);
    await expect(widget.getByText('No items match this search.', { exact: true })).toBeVisible();
    await expect(rows).toHaveCount(0);

    await search.fill('mug');
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText('Steel mug');
    await expect(widget.locator('.inventory-summary')).toContainText('Total $18');
    await page.goBack();
    await expect(search).toHaveValue('lamp & bag');
    await expect(widget.getByText('No items match this search.', { exact: true })).toBeVisible();
    await page.goForward();
    await expect(search).toHaveValue('mug');
    await expect(rows).toHaveCount(1);
});

test('inventory restores the saved layout and the URL filter after a reload', async ({ page }) => {
    await page.goto('/demo/?q=mug#inventory');
    const widget = page.locator('#inventory');
    const search = widget.getByRole('searchbox', { name: 'Search items' });
    const rows = widget.locator('.inventory-row');
    await expect(search).toHaveValue('mug');
    await expect(rows).toHaveCount(1);

    const compact = widget.getByRole('button', { name: 'Compact' });
    await compact.click();
    await expect(compact).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(compact).toHaveAttribute('aria-pressed', 'true');
    await expect(search).toHaveValue('mug');
    await expect(rows).toHaveCount(1);
});

test('inventory loading and error states keep the last successful rows available', async ({ page }) => {
    let respond;
    const responseGate = new Promise(resolve => { respond = resolve; });
    await page.route('**/inventory-reordered.json', async route => {
        await responseGate;
        await route.fulfill({ json: { reason: 'Unavailable' }, status: 503 });
    });

    await page.goto('/demo/#inventory');
    const inventory = page.locator('#inventory');
    await expect(inventory.locator('.inventory-row')).toHaveCount(4);
    const reload = inventory.getByRole('button', { name: 'Reload in a new order' });
    await reload.click();
    try {
        await expect(reload).toBeDisabled();
        await expect(inventory.getByText('Loading items…', { exact: true })).toBeVisible();
    } finally {
        respond();
    }
    await expect(inventory.getByRole('alert')).toHaveText('Request failed with status 503');
    await expect(reload).toBeEnabled();
    await expect(inventory.locator('.inventory-row')).toHaveCount(4);
});
