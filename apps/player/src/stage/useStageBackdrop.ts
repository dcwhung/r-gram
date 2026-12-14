import { useEffect } from 'react';
import type { Overlay, Scene } from '../app/stageReducer';
import { BACKDROP_COLORS, type BackdropToken } from './backdropColors';

/*
 * 安全區外面（狀態列、底部指示條後面、闊畫面兩邊）嘅底色（backlog B-014）。
 * `#root` 同頁面用 `var(--stage-backdrop, var(--color-flag-bg))`（styles/global.css；未設之前係 Preload 嘅黑色，S-268）；
 * 場景喺 <html> 設呢個變數，等兩邊一致。
 * 舊 iOS、Android Chrome 嘅工具列色（`<meta name="theme-color">`）都跟場景（B-094 ④，用戶 2026-12-09 揀 B）。
 */
const PROPERTY = '--stage-backdrop';
const THEME_COLOR_SELECTOR = 'meta[name="theme-color"]';

const SCENE_BACKDROP: Readonly<Record<Scene, BackdropToken>> = {
    // Preload 旗幟畫面係黑底
    preload: '--color-flag-bg',
    home: '--color-stage',
    discChange: '--color-stage',
    // 歌單壓暗成部唱片機（T-037 定暗層之後跟返佢嘅色）
    list: '--color-stage-dimmed',
};

/**
 * 電腦（CR-033 D240、D244）：機身外面成個頁面都係枱面，由開 app（Preload）起到開住歌書、弧線歌單都唔變
 *（暗層限喺機身入面）
 */
export const DESK_BACKDROP: BackdropToken = '--color-desk-table';

/** 歌書（T-072）嘅暗層同歌單一樣係黑色 80%；電視嘅淡白層照用場景嘅底色 */
export const backdropFor = (scene: Scene, overlay: Overlay = null): BackdropToken =>
    overlay === 'booklet' ? SCENE_BACKDROP.list : SCENE_BACKDROP[scene];

/** 設 theme-color 做 `color`，交返一個還原原本值（index.html 嘅 Preload 黑色）嘅函數；頁面冇 meta 就乜都唔做 */
const applyThemeColor = (color: string): (() => void) => {
    const meta = document.querySelector<HTMLMetaElement>(THEME_COLOR_SELECTOR);
    if (!meta) return () => undefined;
    const original = meta.content;
    meta.content = color;
    return () => {
        meta.content = original;
    };
};

/** 掛住嘅時候設 `--stage-backdrop` 同 theme-color，拆走時清返／還原 */
export const useStageBackdrop = (token: BackdropToken): void => {
    useEffect(() => {
        const { style } = document.documentElement;
        style.setProperty(PROPERTY, `var(${token})`);
        const restoreThemeColor = applyThemeColor(BACKDROP_COLORS[token]);
        return () => {
            style.removeProperty(PROPERTY);
            restoreThemeColor();
        };
    }, [token]);
};
