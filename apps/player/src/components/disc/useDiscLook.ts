import { useCoversFailed } from './coverFailures';
import { type DiscIdentity, type DiscLook, discLookOf } from './discFace';
import type { DiscStyle } from './discStyle';

export interface DiscLookInput {
    /** 真碟揀碟面要嘅嘢；Favourites 碟 = null */
    identity: DiscIdentity | null;
    /** 按類別（或者 CD 開關）嘅碟款 */
    discStyle: DiscStyle;
    coverUrl: string | null;
    thumbUrl: string | null;
}

/**
 * 呢隻碟而家嘅碟面同碟款（T-158）：跟共用嘅封面失敗記錄（D202）；要畫嘅圖全部失敗先算失敗。
 * 碟同碟疊嘅白紗都用佢，所以單曲由圖案黑膠變黑膠時兩樣一齊變（R-41）
 */
export const useDiscLook = ({ identity, discStyle, coverUrl, thumbUrl }: DiscLookInput): DiscLook =>
    discLookOf(identity, discStyle, useCoversFailed(thumbUrl, coverUrl));
