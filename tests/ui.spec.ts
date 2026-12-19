import {test, expect} from '@playwright/test';

test('Sample BrowserTest', async ({browser}) => {
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto('https://automationexercise.com/');
    await context.close();
});

test('Sample Page Test', async ({page}) => {
    await page.goto('https://automationexercise.com/');
});