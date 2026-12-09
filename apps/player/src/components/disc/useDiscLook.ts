import { useCoversFailed } from './coverFailures';
import { type DiscFaceLook, type DiscIdentity, discLookOf } from './discFace';
import type { DiscStyle } from './discStyle';

export interface DiscLookInput {
    /** 真碟揀碟面要嘅嘢；Favourites 碟 = null */
    identity: DiscIdentity | null;
    /** 按類別（或者 CD 開關）嘅碟款 */
    discStyle: DiscStyle;
    /**
     * 判斷失敗用嘅網址（D202）：通常 = 要畫嘅縮圖同大封面；碟疊唔係正中嘅碟只畫縮圖，冇縮圖就睇大封面嘅失敗記錄
     *（W-095），所以同「畫乜」分開
     */
    failureUrls: readonly (string | null)[];
}

/**
 * 呢隻碟而家嘅碟面同碟款（T-158）：跟共用嘅封面失敗記錄（D202）；判斷用嘅圖全部失敗先算失敗。
 * 碟同碟疊嘅白紗都用佢，所以單曲由圖案黑膠變黑膠時兩樣一齊變（R-41）
 */
export const useDiscLook = ({ identity, discStyle, failureUrls }: DiscLookInput): DiscFaceLook =>
    discLookOf(identity, discStyle, useCoversFailed(failureUrls));
