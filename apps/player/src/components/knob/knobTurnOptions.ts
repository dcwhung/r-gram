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
    /**
     * 㩒住旋鈕或者字母盤圈（true）／放手、取消（false）；鍵盤唔算。
     * 擰緊期間外面唔好改刻度格數（W-079：留住嘅空 ♥ 碟鬆手先收）
     */
    onGrab?: (grabbing: boolean) => void;
    /** 有嘢蓋住旋鈕（Duo 打開・直機蓋歌書）：唔接新 pointer；蓋住嗰刻未郁過嘅手勢放棄（S-945） */
    covered?: boolean;
    /** 擰緊時指針嘅角度（碟疊連續跟手指，第 22 版補三）；放手、取消 = null；鍵盤唔報 */
    onLiveTurn?: (deg: number | null) => void;
}
