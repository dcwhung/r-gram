import type { ReactNode } from 'react';
import type { TvButton, TvView } from '../../app/tvView';
import { t } from '../../i18n/t';
import { hitSizeUnits } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { tvSkinK } from '../../stage/layouts/skin/tv';
import { TV_PARTS } from '../../stage/layouts/skin/tvParts';
import { RealDrop, RealFace, RealRing } from '../metal/RealFace';
import { REAL_DEF, realRef } from '../metal/realDefIds';
import { pressable } from '../pressable';
import { ratio } from '../svgNumber';
import { Blurred } from './TvEffects';

/* 設計稿第 25 版 tvButtonReal()：倒角銀圈 + 凹面拉絲鋁 + 凹刻 icon；生效嗰粒 = view.glow 光圈、圈、icon（預覽 px） */
const { button } = TV_PARTS;
/** 預覽座標入面畫，k = 1 */
const UNIT = 1;

/** icon 喺 12 × 12 嘅格（設計稿 ICON） */
const ICONS: Readonly<Record<TvButton, ReactNode>> = {
    play: <path d="M3.6 2 10 6 3.6 10z" />,
    pause: <path d="M3.2 2.2H5.2V9.8H3.2zM6.8 2.2H8.8V9.8H6.8z" />,
    stop: <rect x="2.8" y="2.8" width="6.4" height="6.4" rx=".9" />,
};

const ORDER: readonly TvButton[] = ['play', 'pause', 'stop'];

export interface TvHandlers {
    onPlay: () => void;
    onPause: () => void;
    onStop: () => void;
    /** 音量旋鈕（T-061）：0–1 */
    onVolume: (level: number) => void;
    onToggleMute: () => void;
    /** 快轉／倒轉旋鈕（T-061）：正數快轉、負數倒轉（秒） */
    onSeekBy: (deltaSec: number) => void;
    onSeekTo: (positionSec: number) => void;
}

/** 著燈：模糊光圈 + 淺落影 + 實色圈；唔著燈：兩層落影 */
const Halo = ({ lit, glow }: { lit: boolean; glow: string }) => {
    const { r, halo, ring } = button;
    if (!lit) {
        return button.drops.map((drop) => (
            <RealDrop key={drop.blur} cx={0} cy={0} r={r} drop={drop} k={UNIT} />
        ));
    }
    return (
        <>
            <Blurred std={halo.std} opacity={halo.opacity}>
                <circle r={r + halo.grow} fill="none" stroke={glow} strokeWidth={halo.width} />
            </Blurred>
            <RealDrop cx={0} cy={0} r={r} drop={button.litDrop} k={UNIT} />
            <RealRing cx={0} cy={0} r={r + ring.grow} stroke={glow} width={ring.width} />
        </>
    );
};

/** 一粒掣嘅樣（以掣中心做原點） */
const ButtonFace = ({ name, lit, glow }: { name: TvButton; lit: boolean; glow: string }) => {
    const { r, bevel, rim, face, iconHalf, emboss } = button;
    return (
        <>
            <Halo lit={lit} glow={glow} />
            <circle
                r={r}
                fill={realRef(REAL_DEF.bevel)}
                stroke={bevel.color}
                strokeWidth={bevel.width}
            />
            <RealRing
                cx={0}
                cy={0}
                r={r - rim.inset}
                stroke={realRef(REAL_DEF.rim)}
                width={rim.width}
            />
            <RealFace cx={0} cy={0} r={face} k={UNIT} sunk />
            <g
                transform={`translate(${ratio(emboss.dx - iconHalf)} ${ratio(emboss.dy - iconHalf)})`}
                fill={emboss.color}
                opacity={emboss.opacity}
            >
                {ICONS[name]}
            </g>
            <g
                data-part="tv-button-icon"
                transform={`translate(${-iconHalf} ${-iconHalf})`}
                fill={lit ? glow : button.icon}
            >
                {ICONS[name]}
            </g>
        </>
    );
};

interface TvButtonsProps {
    layout: StageLayout;
    view: TvView;
    handlers: TvHandlers;
    /** 熄機期間鎖住（Technical Spec「MV 電視過場」） */
    locked: boolean;
}

const pressOf = (handlers: TvHandlers): Record<TvButton, () => void> => ({
    play: handlers.onPlay,
    pause: handlers.onPause,
    stop: handlers.onStop,
});

/** ▶ ❚❚ ■（D26：喺機身下面，每粒 44pt 感應範圍唔重疊）；著燈嗰粒 = `aria-pressed`（設計稿） */
export const TvButtons = ({ layout, view, handlers, locked }: TvButtonsProps) => {
    const { buttons } = layout.tv;
    const hit = hitSizeUnits(layout);
    const press = pressOf(handlers);
    const k = ratio(tvSkinK(layout.tv.w) * (buttons.faceScale ?? 1));
    return ORDER.map((name, i) => {
        const x = buttons.xs[i] ?? 0;
        const { y } = buttons;
        const lit = view.active === name;
        return (
            <g
                key={name}
                className="tv-button"
                data-part={`tv-${name}`}
                aria-label={t(`mv.${name}`)}
                aria-pressed={lit}
                aria-disabled={locked}
                {...pressable(press[name], locked)}
            >
                <rect
                    data-focus-ring=""
                    x={x - hit / 2}
                    y={y - hit / 2}
                    width={hit}
                    height={hit}
                    fill="transparent"
                />
                <g transform={`translate(${x} ${y}) scale(${k})`}>
                    <ButtonFace name={name} lit={lit} glow={view.glow} />
                </g>
            </g>
        );
    });
};
