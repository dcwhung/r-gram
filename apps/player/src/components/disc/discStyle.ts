/*
 * 碟款（Functional Spec D123；設計稿第 21 版補一 DISC_STYLES、DISC_RULE）：錄音室專輯 = 黑膠 + 圓標；
 * 其他類別 = 圖案黑膠；Favourites 碟 = 紅色圓標黑膠；第 20 版嘅 CD 只由開關揀（後備，正式 app 唔用）。
 */
import type { ReleaseCategory } from '@r-gram/catalog';

export const DISC_STYLE = {
    VINYL_LABEL: 'vinyl-label',
    PICTURE_DISC: 'picture-disc',
    CD: 'cd',
} as const;

export type DiscStyle = (typeof DISC_STYLE)[keyof typeof DISC_STYLE];

/** 碟款開關：按類別（正式 app）或者全部用第 20 版 CD（後備） */
export const DISC_LOOK = {
    BY_CATEGORY: 'by-category',
    CD: 'cd',
} as const;

export type DiscLook = (typeof DISC_LOOK)[keyof typeof DISC_LOOK];

/** 碟款開關而家揀咗邊款（設計稿頁頂嘅切換；正式 app 按類別，CD 留做後備，唔用） */
export const ACTIVE_DISC_LOOK: DiscLook = DISC_LOOK.BY_CATEGORY;

/** Favourites 碟（♥）：唔係內容資料嘅類別，自己一款 */
export const FAVOURITES_DISC = 'favourites';

export type DiscKind = ReleaseCategory | typeof FAVOURITES_DISC;

/** 設計稿 DISC_RULE：冇列明嘅類別用 other */
const DISC_RULE: Readonly<Partial<Record<DiscKind, DiscStyle>> & { other: DiscStyle }> = {
    album: DISC_STYLE.VINYL_LABEL,
    [FAVOURITES_DISC]: DISC_STYLE.VINYL_LABEL,
    other: DISC_STYLE.PICTURE_DISC,
};

/** 一隻碟用邊款：CD 開關開咗就全部 CD；否則按類別（DISC_RULE） */
export const discStyleFor = (kind: DiscKind, look: DiscLook = ACTIVE_DISC_LOOK): DiscStyle => {
    if (look === DISC_LOOK.CD) return DISC_STYLE.CD;
    return DISC_RULE[kind] ?? DISC_RULE.other;
};

/** 黑膠兩款（圓標、圖案）：細碟孔、中軸 + 唱片壓碟；CD：大碟孔、唱片夾 */
export const isVinyl = (style: DiscStyle): boolean => style !== DISC_STYLE.CD;
