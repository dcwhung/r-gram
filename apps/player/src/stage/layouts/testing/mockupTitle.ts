import type { InfoLayout } from '../types';

/**
 * 最長嘅三個碟名（Duo 設計稿 LONGEST_ALBUM_TITLES，用戶 2026-12-10）
 */
export const LONGEST_ALBUM_TITLES = [
    'RubberBand Ciao 2021 (Live)',
    'RubberBand Concert #1 (Live)',
    'We Are RubberBand (Greatest Hits)',
] as const;

/** 設計稿 textWidth()：中日韓字 1 個字級，其他 0.56 個；每個字加字距 */
const LATIN_EM = 0.56;
const CJK_FROM = 0x2e7f;
/** 設計稿碟名字距 1、字級 88（textWidth(title, 1, 1 / 88)） */
const TITLE_SPACING_PER_EM = 1 / 88;

const mockupWidthPerEm = (text: string) =>
    [...text].reduce(
        (sum, ch) =>
            sum + ((ch.codePointAt(0) ?? 0) > CJK_FROM ? 1 : LATIN_EM) + TITLE_SPACING_PER_EM,
        0,
    );

/**
 * 設計稿 info()（template.html 約第 1804 行）嘅碟名字級：(右界 − 70) ÷ textWidth(title, 1, 1/88)，最大 88；
 * 右界 = 播緊 maxRight、拎住另一隻碟 rightWhenHeld
 */
export const mockupTitleSize = ({ title }: InfoLayout, text: string, held: boolean): number =>
    Math.min(
        title.latin.size,
        ((held ? title.rightWhenHeld : title.maxRight) - title.x) / mockupWidthPerEm(text),
    );

/** 最長碟名喺播緊同拎住另一隻碟兩種情況，設計稿縮到最細嘅字級 */
export const smallestLongestTitleSize = (info: InfoLayout): number =>
    Math.min(
        ...LONGEST_ALBUM_TITLES.flatMap((text) =>
            [false, true].map((held) => mockupTitleSize(info, text, held)),
        ),
    );
