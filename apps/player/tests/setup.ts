import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';

// jsdom 冇 canvas：getContext 會喺 console 報「Not implemented」。當瀏覽器畀唔到 2D context（元件要識處理），
// 要畫嘢嘅測試自己 spy 一個假 context
if (typeof HTMLCanvasElement !== 'undefined') {
    HTMLCanvasElement.prototype.getContext = (() =>
        null) as typeof HTMLCanvasElement.prototype.getContext;
}

/** 預設 viewport = 直度手機（jsdom 預設 1024 × 768 打橫唔夠闊，會出「請打直」，CR-029 D219） */
const PHONE_PORTRAIT_VIEWPORT = { width: 393, height: 852 };

const setPhonePortraitViewport = () => {
    // node 環境（*.node.test）冇 window
    if (typeof window === 'undefined') return;
    Object.defineProperty(window, 'innerWidth', {
        configurable: true,
        writable: true,
        value: PHONE_PORTRAIT_VIEWPORT.width,
    });
    Object.defineProperty(window, 'innerHeight', {
        configurable: true,
        writable: true,
        value: PHONE_PORTRAIT_VIEWPORT.height,
    });
};

// 測試唔准真係上網：預設一律失敗，要用就自己 mock
beforeEach(() => {
    setPhonePortraitViewport();
    vi.stubGlobal(
        'fetch',
        vi.fn(() => Promise.reject(new TypeError('network disabled in tests'))),
    );
});

afterEach(() => {
    vi.unstubAllGlobals();
    cleanup();
    globalThis.localStorage?.clear();
});
