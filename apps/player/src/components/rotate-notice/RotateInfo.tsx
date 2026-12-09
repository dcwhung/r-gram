import type { CSSProperties } from 'react';
import { t } from '../../i18n/t';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { RotateTitle } from './RotateTitle';
import { type RotateView, trackLine } from './rotateView';

const { bars } = PHONE_LAYOUT.info;
const PERCENT = 100;
const RATIO_DIGITS = 100;
const ratio = (value: number) => Math.round(value * RATIO_DIGITS) / RATIO_DIGITS;

/** 歌名前面三條音量條：高度同跳動範圍跟主畫面（幾何表 info.bars） */
const Bars = ({ accent, moving }: { accent: string; moving: boolean }) => (
    <span className="rotate-notice__bars" data-moving={moving || undefined} aria-hidden="true">
        {bars.levels.map((level, index) => (
            <i
                // 位置就係身份
                key={index}
                style={
                    {
                        height: `${level * PERCENT}%`,
                        background: accent,
                        '--eq-lo': ratio(bars.low / level),
                        '--eq-hi': ratio(bars.high / level),
                    } as CSSProperties
                }
            />
        ))}
    </span>
);

/** 碟名 · 年份（冇年份就淨係碟名），尾隨一條著燈色線 */
const AlbumLine = ({ view }: { view: RotateView }) => (
    <p className="rotate-notice__album">
        <span>{view.albumTitle}</span>
        {view.year === null ? null : (
            <>
                <i aria-hidden="true"> · </i>
                {view.year}
            </>
        )}
    </p>
);

/** 「播放中：第 07 首 · 0:43 / 4:31」 */
const statusLine = (view: RotateView): string => {
    const status = t(view.statusKey);
    const track = trackLine(view.trackNo, view.elapsedText);
    return track ? t('rotate.statusLine', { status, track }) : status;
};

/** 右邊資訊（CR-025）：碟名 · 年份、歌名、狀態行、進度線。唔係 live region：每秒更新唔好讀出 */
export const RotateInfo = ({ view }: { view: RotateView }) => (
    <div className="rotate-notice__info" style={{ '--rotate-glow': view.glow } as CSSProperties}>
        <AlbumLine view={view} />
        <p className="rotate-notice__song">
            <Bars accent={view.accent} moving={view.state === 'playing'} />
            <RotateTitle title={view.title} />
        </p>
        <p className="rotate-notice__status">{statusLine(view)}</p>
        <div className="rotate-notice__progress" data-part="rotate-progress">
            <div
                data-part="rotate-progress-fill"
                style={{ width: `${Math.min(1, Math.max(0, view.progress)) * PERCENT}%` }}
            />
        </div>
    </div>
);
