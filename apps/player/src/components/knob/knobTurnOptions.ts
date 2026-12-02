import type { StageLayout } from '../../stage/layouts';

export interface KnobTurnOptions {
    layout: StageLayout;
    positions: number;
    current: number;
    open: boolean;
    /** 打開字母盤 */
    onStart: () => void;
    /** 最近嗰隻碟變咗（擰、方向鍵） */
    onTurn: (position: number) => void;
    /** 收埋字母盤，留喺指住嗰隻碟（輕㩒、㩒外面、Enter／Space） */
    onEnd: () => void;
    /** 取消（Esc）：收埋字母盤，返去開始嗰隻碟（D102） */
    onCancel: () => void;
}
