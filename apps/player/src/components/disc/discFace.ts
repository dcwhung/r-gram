/*
 * 冇封面同封面載入失敗嘅碟面（Functional Spec D196–D199、D202；設計稿第 26 版 coverlessFace()、failedFace()、
 * blankLabel()；Technical Spec「CR-023 → 碟面」）。純函數：揀碟面、碟款同圓標嘅顏色。
 */
import type { ReleaseCategory } from '@r-gram/catalog';
import { t } from '../../i18n/t';
import type { BrandLabelLayout, DiscStylesLayout } from '../../stage/layouts';
import { DISC_STYLE, type DiscStyle } from './discStyle';
import { inkOn, LABEL_INK, type LabelInk } from './labelInk';

export const DISC_FACE = {
    /** 有封面（載入中都係：先見專輯色，D202） */
    COVER: 'cover',
    /** 單曲冇封面或者封面載入失敗：黑膠 + 米白圓標 +「Single」（D196） */
    SINGLE_BLANK: 'single-blank',
    /** 冇封面（D197、D198） */
    COVERLESS: 'coverless',
    /** 有封面但載入失敗（D199） */
    FAILED: 'failed',
} as const;

export type DiscFace = (typeof DISC_FACE)[keyof typeof DISC_FACE];

/** 一隻真碟（唔係 Favourites 碟）揀碟面要知嘅嘢 */
export interface DiscIdentity {
    category: ReleaseCategory;
    /** 碟名（資料，唔翻譯） */
    title: string;
    /** 內容資料有封面（揀中嗰張有大封面或者縮圖） */
    hasCover: boolean;
}

const SINGLE: ReleaseCategory = 'single';

/** 揀碟面：單曲冇封面或者失敗 = SINGLE_BLANK；其他冇封面 = COVERLESS；失敗 = FAILED */
export const discFaceOf = ({ category, hasCover }: DiscIdentity, failed: boolean): DiscFace => {
    const blank = !hasCover || failed;
    if (category === SINGLE && blank) return DISC_FACE.SINGLE_BLANK;
    if (!hasCover) return DISC_FACE.COVERLESS;
    return failed ? DISC_FACE.FAILED : DISC_FACE.COVER;
};

export interface DiscFaceLook {
    face: DiscFace;
    style: DiscStyle;
}

/**
 * 碟面 + 碟款：單曲（平時圖案黑膠）SINGLE_BLANK 改用黑膠 + 圓標（D196，覆蓋 D123）；
 * CD 開關（後備）同 Favourites 碟（`identity` = null）唔變（D202）
 */
export const discLookOf = (
    identity: DiscIdentity | null,
    style: DiscStyle,
    failed: boolean,
): DiscFaceLook => {
    if (!identity || style === DISC_STYLE.CD) return { face: DISC_FACE.COVER, style };
    const face = discFaceOf(identity, failed);
    return { face, style: face === DISC_FACE.SINGLE_BLANK ? DISC_STYLE.VINYL_LABEL : style };
};

/** 圓標：底色、logo 同字嘅墨色、字 */
export interface BrandLabelFace {
    fill: string;
    ink: LabelInk;
    word: string;
}

/**
 * 封面嗰層畫乜：`disc` = 成隻碟嘅底色（圖案黑膠嘅位；圓標款 = null，封面層本身就係圓標）；
 * `labelScale` = 圓標半徑 ÷ 封面層半徑；`label` = 圓標
 */
export interface BrandFace {
    disc: string | null;
    labelScale: number;
    label: BrandLabelFace;
}

export interface BrandFaceInput {
    look: DiscFaceLook;
    identity: DiscIdentity | null;
    accent: string;
    brand: BrandLabelLayout;
    discStyles: DiscStylesLayout;
}

/** 圖案黑膠嘅位：成隻碟 = 米白（冇封面）或者專輯色（失敗），中間黑色圓標（同黑膠圓標一樣大）+ 白 */
const pictureFace = (disc: string, title: string, input: BrandFaceInput): BrandFace => ({
    disc,
    labelScale: input.discStyles.vinylLabel.label,
    label: { fill: input.brand.dark, ink: LABEL_INK.WHITE, word: title },
});

const labelFace = (label: BrandLabelFace): BrandFace => ({ disc: null, labelScale: 1, label });

/** 冇封面／失敗嘅碟面；有封面（或者 CD、Favourites 碟）= null */
export const brandFaceFor = (input: BrandFaceInput): BrandFace | null => {
    const { look, identity, accent, brand } = input;
    if (!identity || look.face === DISC_FACE.COVER) return null;
    const { title } = identity;
    if (look.face === DISC_FACE.SINGLE_BLANK) {
        return labelFace({ fill: brand.paper, ink: LABEL_INK.BLACK, word: t('disc.singleWord') });
    }
    const coverless = look.face === DISC_FACE.COVERLESS;
    if (look.style === DISC_STYLE.PICTURE_DISC) {
        return pictureFace(coverless ? brand.paper : accent, title, input);
    }
    return coverless
        ? labelFace({ fill: brand.paper, ink: LABEL_INK.BLACK, word: title })
        : labelFace({ fill: accent, ink: inkOn(accent), word: title });
};
