import { expect, test } from '@playwright/test';

test('opening View HTML leaves the other cards and their previews the same height', async ({ page }) => {
    const otherHeights = () => page.locator('#examples .exhibit:not(#json)').evaluateAll(cards =>
        cards.map(card => ({
            card: card.getBoundingClientRect().height,
            preview: card.querySelector('.exhibit-stage').getBoundingClientRect().height,
        })),
    );

    for (const width of [1280, 900, 390]) {
        await page.setViewportSize({ width, height: 850 });
        await page.goto('/demo/#examples');

        const card = page.locator('#json');
        const summary = card.locator('summary');
        const preview = card.locator('.exhibit-stage');
        const before = await otherHeights();
        const cardHeight = (await card.boundingBox()).height;
        const previewHeight = (await preview.boundingBox()).height;

        await summary.click();
        await expect(card.locator('pre code').last()).toBeVisible();
        expect((await card.boundingBox()).height).toBeGreaterThan(cardHeight);
        expect((await preview.boundingBox()).height).toBeCloseTo(previewHeight);
        expect(await otherHeights(), 'Card heights at ' + width + 'px').toEqual(before);

        await summary.click();
        await expect(card.locator('pre code').last()).toBeHidden();
        expect((await card.boundingBox()).height).toBeCloseTo(cardHeight);
        expect(await otherHeights()).toEqual(before);
    }
});
