/*
 * 媒體探針：播放端嘅 `<audio>` 唔放入 DOM（audioEngine：成個 app 一個 element），E2E 睇唔到佢。
 * init script 包住 `HTMLMediaElement.prototype.play`，記低 call 過 play() 嘅 element，之後喺頁面入面讀佢嘅狀態
 *（播緊、位置、src），同每次 `ended` 嘅時間（performance.now()，播完流程計 D99 嘅 3 秒）。
 * 唔改 app code；淨係記低，原本嘅 play() 照行。
 */
import type { Page } from '@playwright/test';

export interface MediaState {
    /** `currentSrc`（假主機網址） */
    src: string;
    paused: boolean;
    ended: boolean;
    currentTime: number;
    duration: number;
}

export type MediaKind = 'audio' | 'video';

export interface EndedEvent {
    src: string;
    /** performance.now()（同頁面入面量嘅時間比） */
    at: number;
}

interface ProbeWindow {
    __e2eMedia?: HTMLMediaElement[];
    __e2eEnded?: EndedEvent[];
}

/** 每個 page 開 app 之前裝一次（bootApp） */
export const installMediaProbe = (page: Page) =>
    page.addInitScript(() => {
        const seen: HTMLMediaElement[] = [];
        const ended: EndedEvent[] = [];
        Object.assign(window, { __e2eMedia: seen, __e2eEnded: ended });
        const onEnded = (event: Event) => {
            const media = event.currentTarget as HTMLMediaElement;
            ended.push({ src: media.currentSrc, at: performance.now() });
        };
        const play = HTMLMediaElement.prototype.play;
        HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
            if (!seen.includes(this)) {
                seen.push(this);
                this.addEventListener('ended', onEnded);
            }
            return play.call(this);
        };
    });

/** 最後一個 call 過 play() 嘅 `<audio>`／`<video>`；未 play 過 = null */
export const readMedia = (page: Page, kind: MediaKind): Promise<MediaState | null> =>
    page.evaluate((tag) => {
        const seen = (window as ProbeWindow).__e2eMedia ?? [];
        const element = seen.filter((media) => media.tagName.toLowerCase() === tag).at(-1);
        if (!element) return null;
        const { currentSrc: src, paused, ended, currentTime, duration } = element;
        return { src, paused, ended, currentTime, duration };
    }, kind);

/** 播完過嘅媒體（次序跟時間） */
export const readEnded = (page: Page): Promise<EndedEvent[]> =>
    page.evaluate(() => [...((window as ProbeWindow).__e2eEnded ?? [])]);
