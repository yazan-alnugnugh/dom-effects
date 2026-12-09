import { expect, test } from '@playwright/test';

test('the HTML collection editor adds and removes labels and guards against duplicates', async ({ page }) => {
    await page.goto('/docs/action-assign.html');
    const list = page.getByRole('list', { name: 'Labels' });
    const field = page.getByRole('textbox', { name: 'New label' });
    const count = page.getByLabel('Label count');
    await expect(count).toHaveText('2');

    await field.fill('Accessibility');
    await field.press('Enter');
    await expect(list.getByText('Accessibility', { exact: true })).toBeVisible();
    await expect(count).toHaveText('3');
    await expect(field).toHaveValue('');

    await field.fill('Accessibility');
    await expect(page.getByRole('button', { name: 'Add label' })).toBeDisabled();
    await expect(page.getByText('This label already exists.', { exact: true })).toBeVisible();
    await expect(count).toHaveText('3');

    await list.getByRole('listitem').filter({ hasText: 'Accessibility' })
        .getByRole('button', { name: 'Remove' }).click();
    await expect(list.getByRole('listitem')).toHaveCount(2);
    await expect(count).toHaveText('2');
    await expect(page.getByRole('button', { name: 'Add label' })).toBeEnabled();
});

test('the condition example carries a result to a later action only when allowed', async ({ page }) => {
    await page.goto('/docs/action-when.html');
    const total = page.getByLabel('Total', { exact: true });
    const showTotal = page.getByRole('button', { name: 'Show total' });
    await showTotal.click();
    await expect(total).toBeEmpty();
    await page.getByRole('button', { name: 'Add one' }).click();
    await showTotal.click();
    await expect(total).toHaveText('12');
});
