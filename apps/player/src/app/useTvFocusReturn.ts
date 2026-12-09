import { useFocusReturn } from '../components/focusTrap';

/** MV 掣（三粒細掣入面 icon = mv 嗰粒） */
const MV_BUTTON = '[data-part="small-buttons"] [data-icon="mv"]';

/**
 * 電視收埋之後 focus 交返 MV 掣（電視開住時 focus 喺電視入面，收埋就冇咗；同歌單收返交返碟面一樣，S-074）；
 * 掣讀屏睇唔到（淡出、inert）就唔交（A-009）。回傳背後唱片機嗰層嘅 ref（喺佢入面搵掣）
 */
export const useTvFocusReturn = (tvShown: boolean) =>
    useFocusReturn<HTMLDivElement>(tvShown, MV_BUTTON);
