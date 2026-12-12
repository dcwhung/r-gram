import { t } from '../../i18n/t';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import type { StageLayout } from '../../stage/layouts';
import { hubClearRadius } from '../arc-list/ArcParts';
import { pressable } from '../pressable';
import { px } from '../svgNumber';

/** 暗層嘅擺法（手機全部用預設；Duo 打開・橫，CR-030 設計稿 dimLayer() 嘅 DIM_HINGE、DIM_NO_HOLE） */
export interface VeilShape {
    /** 左邊由邊度起（右屏唱機 = −摺位闊：連摺位一齊蓋） */
    left?: number;
    /** 右邊去到邊（預設舞台闊；Duo 打開・橫左屏歌書 = 成個舞台嘅右邊，S-892） */
    right?: number;
    /** 中間留唔留唱片夾個窿（左屏歌書嘅碟心係虛擬：唔留） */
    hole?: boolean;
    /** 另外一個窿：另一個版面嘅唱片夾，橫移 dx（Duo 打開・橫左屏歌書暗層 = 右屏唱片夾，S-892） */
    holeFrom?: { layout: StageLayout; dx: number };
    /**
     * 喺唔喺 Tab 次序（同一個歌書嘅第二塊暗層：唔喺，Tab 只停一次「關閉歌書」）；唔喺 = 淨係畀手指㩒，
     * 讀屏亦唔讀（唔好有兩粒一樣嘅「關閉歌書」）
     */
    focusable?: boolean;
    /**
     * 透明（Duo 打開・直機蓋：暗底係畫布嗰塊連續漸變 LID_FADE，機蓋淨係留一塊㩒得、Tab 得嘅「關閉歌書」；
     * 設計稿 PANEL_BARE）
     */
    clear?: boolean;
}

/** 唱片夾個窿（evenodd 挖走）；`dx` = 橫移 */
const holePath = (layout: StageLayout, dx = 0): string => {
    const { disc } = layout;
    const clear = px(hubClearRadius(layout));
    return `M${px(disc.x + dx - clear)} ${disc.y}a${clear} ${clear} 0 1 0 ${px(clear * 2)} 0a${clear} ${clear} 0 1 0 ${px(-clear * 2)} 0z`;
};

/**
 * 暗層（設計稿 dimLayer()）：成個舞台黑色 booklet.veil，中間留返唱片夾個窿（播／停照睇得清、照㩒得，決定 5）；
 * 㩒暗位 = 收返歌書。喺碟嘅座標（貼底組）：`top`、`height` 由 bleedSpan 計，蓋埋螢幕頂同底嘅延伸（D111）
 */
export const BookletVeil = ({
    layout,
    top,
    height,
    onClose,
    shape = {},
}: {
    layout: StageLayout;
    top: number;
    height: number;
    onClose: () => void;
    shape?: VeilShape;
}) => {
    const { left = 0, right = DESIGN_WIDTH, hole = true, focusable = true, holeFrom } = shape;
    const className = shape.clear ? 'booklet-veil booklet-veil--clear' : 'booklet-veil';
    const x = px(left);
    const holes = `${hole ? holePath(layout) : ''}${holeFrom ? holePath(holeFrom.layout, holeFrom.dx) : ''}`;
    return (
        <path
            data-part="booklet-veil"
            className={className}
            fillRule="evenodd"
            d={`M${x} ${px(top)}H${px(right)}V${px(top + height)}H${x}z${holes}`}
            opacity={layout.booklet.veil}
            aria-label={t('booklet.close')}
            aria-hidden={focusable ? undefined : true}
            {...pressable(onClose, false, focusable)}
        />
    );
};
