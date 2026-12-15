/*
 * E2E 嘅 `test`：每個 page 都經 hermetic 網絡（network.ts），同時收集 console error、page error 同被擋嘅請求。
 * Spec 一律由呢度 import `test` / `expect`，唔好直接用 `@playwright/test` 嘅。
 */
import { test as base, expect } from '@playwright/test';
import type { E2eDevice, E2eOptions } from '../projects';
import { CATALOG_URL } from './env';
import { type NetworkLog, routeHermetic } from './network';

export interface PageProblems {
    /** `console.error`（連瀏覽器自己報嘅載入失敗） */
    consoleErrors: string[];
    /** 冇人接嘅 exception */
    pageErrors: string[];
    /** 假主機答過乜、擋咗乜（network.ts） */
    network: NetworkLog;
}

interface E2eFixtures extends E2eOptions {
    problems: PageProblems;
}

/** playwright.config.ts 冇設 device = 設定錯：即刻 fail，唔好靜靜雞用錯尺寸 */
const MISSING_DEVICE = undefined as unknown as E2eDevice;

export const test = base.extend<E2eFixtures>({
    device: [MISSING_DEVICE, { option: true }],
    // auto：spec 冇用到 problems 都一樣裝 hermetic 網絡
    problems: [
        async ({ context, page, baseURL }, use) => {
            if (!baseURL) throw new Error('baseURL is not set');
            const problems: PageProblems = {
                consoleErrors: [],
                pageErrors: [],
                network: await routeHermetic(
                    context,
                    new URL(baseURL).origin,
                    CATALOG_URL.pathname,
                ),
            };
            page.on('console', (message) => {
                if (message.type() === 'error') problems.consoleErrors.push(message.text());
            });
            page.on('pageerror', (error) => problems.pageErrors.push(error.message));
            await use(problems);
        },
        { auto: true },
    ],
});

export { expect };
