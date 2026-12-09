import type { StageLayout } from '../../stage/layouts';
import { type BrandFace, brandFaceFor, type DiscFaceLook } from './discFace';
import { type DiscLookInput, useDiscLook } from './useDiscLook';

export interface BrandFaceHookInput extends DiscLookInput {
    /** 專輯色：失敗碟面嘅底色 */
    accent: string;
}

/** 揀圓標顏色要用嘅版面 */
export type BrandFaceLayout = Pick<StageLayout, 'brandLabel' | 'discStyles'>;

export interface BrandFaceResult {
    look: DiscFaceLook;
    /** 冇封面／失敗嘅碟面；有封面（或者 CD、Favourites 碟）= null */
    brand: BrandFace | null;
}

/**
 * 碟面 + 冇封面／失敗時嘅圓標（D196–D202）：碟（`Disc`）同橫向提示頁嘅正方專輯圖（`RotateCover`）共用，
 * 所以兩邊一定跟同一份封面失敗記錄、揀同一款碟面（審計 A-001、A-002）
 */
export const useBrandFace = (
    input: BrandFaceHookInput,
    layout: BrandFaceLayout,
): BrandFaceResult => {
    const { identity, accent } = input;
    const look = useDiscLook(input);
    const brand = brandFaceFor({
        look,
        identity,
        accent,
        brand: layout.brandLabel,
        discStyles: layout.discStyles,
    });
    return { look, brand };
};
