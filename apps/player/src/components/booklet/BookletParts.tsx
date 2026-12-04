import { t } from '../../i18n/t';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import type { StageLayout } from '../../stage/layouts';
import { hubClearRadius } from '../arc-list/ArcParts';
import { pressable } from '../pressable';
import { px } from '../svgNumber';

/**
 * 暗層（設計稿 dimLayer()）：成個舞台黑色 booklet.veil，中間留返唱片夾個窿（播／停照睇得清、照㩒得，決定 5）；
 * 㩒暗位 = 收返歌書。喺碟嘅座標（貼底組）：`top`、`height` 由 bleedSpan 計，蓋埋螢幕頂同底嘅延伸（D111）
 */
export const BookletVeil = ({
    layout,
    top,
    height,
    onClose,
}: {
    layout: StageLayout;
    top: number;
    height: number;
    onClose: () => void;
}) => {
    const { disc } = layout;
    const clear = px(hubClearRadius(layout));
    const hole = `M${px(disc.x - clear)} ${disc.y}a${clear} ${clear} 0 1 0 ${px(clear * 2)} 0a${clear} ${clear} 0 1 0 ${px(-clear * 2)} 0z`;
    return (
        <path
            data-part="booklet-veil"
            className="booklet-veil"
            fillRule="evenodd"
            d={`M0 ${px(top)}H${DESIGN_WIDTH}V${px(top + height)}H0z${hole}`}
            opacity={layout.booklet.veil}
            aria-label={t('booklet.close')}
            {...pressable(onClose)}
        />
    );
};
