import type { RefObject } from 'react';
import { t } from '../../i18n/t';
import { heartHitPoint, heartPoint, hitSizeUnits } from '../../stage/geometry';
import type { Point, StageLayout } from '../../stage/layouts';
import { DEF, ref } from '../metal/defIds';
import { Icon } from '../icons/Icon';
import { pressable } from '../pressable';
import { px, ratio } from '../svgNumber';
import { DIAL_PART_PROPS } from './dialParts';
import { KNOB_SHAPE } from './knobShape';
import { useFocusHandoff } from './useFocusHandoff';
import './knob.css';

interface FavHeartProps {
    layout: StageLayout;
    /** 字母盤打開：♥ 沿同一個角度滑出去字母盤，放大 */
    open: boolean;
    /** 身處 Favourites 碟：轉紅 */
    lit: boolean;
    onPress: () => void;
    /** 俾歌單嘅暗層蓋住（S-074）：Tab 唔到、讀屏唔讀 */
    covered?: boolean;
    /** 有 ♥ 碟（D141：冇收藏 = 收埋：淡出、㩒唔到、Tab 唔到、讀屏唔讀） */
    shown?: boolean;
    /** 收埋嗰陣佢有 focus：交畀呢個元素（旋鈕；S-317） */
    focusOnHide?: RefObject<SVGElement | null>;
}

const { heart } = KNOB_SHAPE;
const translate = ({ x, y }: Point) => `translate(${px(x)}px, ${px(y)}px)`;

const Glyph = ({ lit }: { lit: boolean }) => (
    <>
        {lit && (
            <g data-part="heart-glow" opacity={heart.haloOpacity} filter={ref(DEF.glow)}>
                <Icon
                    name="heart"
                    cx={0}
                    cy={0}
                    size={heart.full + heart.haloExtra}
                    color={heart.lit}
                />
            </g>
        )}
        <Icon name="heart" cx={0} cy={0} size={heart.full} color={lit ? heart.lit : heart.color} />
    </>
);

/**
 * 刻度最尾嘅 ♥（設計稿 favHeart()）：一㩒去 Favourites 碟；身處嗰隻碟時轉紅。
 * 平時細（刻度一格），喺刻度線外面；轉碟時沿同一個角度滑出去字母盤、放大（CSS 過場）。
 * ♥ 細，所以感應方格由旋鈕邊向外伸（唔同旋鈕重疊），轉碟時跟住心形。
 * 屬於字母盤（D132）：字母盤開住時㩒 ♥ 照去 Favourites 碟，字母盤留住。
 * 冇收藏就冇 ♥ 碟（D141，設計稿第 22 版 favHeart()）：♥ 收埋（照畫，等收藏第一首時淡入返）。
 */
export const FavHeart = (props: FavHeartProps) => {
    const { layout, open, lit, onPress, covered = false, shown = true } = props;
    const heartRef = useFocusHandoff<SVGGElement>(shown, props.focusOnHide);
    const unreachable = covered || !shown;
    const progress = open ? 1 : 0;
    const half = hitSizeUnits(layout) / 2;
    const scale = open ? 1 : layout.scale.heart / heart.full;
    return (
        <g
            ref={heartRef}
            className="fav-heart"
            aria-label={t('favourites.go')}
            aria-pressed={lit}
            aria-hidden={unreachable || undefined}
            data-shown={shown}
            pointerEvents={shown ? undefined : 'none'}
            {...DIAL_PART_PROPS}
            {...pressable(onPress, unreachable, !unreachable)}
        >
            <g
                data-part="heart-hit"
                className="knob-move"
                style={{ transform: translate(heartHitPoint(layout, progress)) }}
            >
                <rect x={-half} y={-half} width={half * 2} height={half * 2} fill="transparent" />
            </g>
            <g
                data-part="heart-glyph"
                className="knob-move"
                style={{
                    transform: `${translate(heartPoint(layout, progress))} scale(${ratio(scale)})`,
                }}
            >
                <Glyph lit={lit} />
            </g>
        </g>
    );
};
