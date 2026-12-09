import type { CatalogTrack } from '@r-gram/catalog';
import { useMemo } from 'react';
import { t } from '../../i18n/t';
import type { InfoLayout } from '../../stage/layouts';
import { padTrackNumber } from '../../utils/formatTime';
import type { TextMeasure } from '../../utils/textMeasure';
import { px } from '../svgNumber';
import { EqBars } from './EqBars';
import { FavouriteHeart } from './FavouriteHeart';
import { noteOf } from './noteLine';
import { fitSongTitle, type SongFit } from './songFit';
import { SongNote } from './SongNote';
import { SongOrigin } from './SongOrigin';

interface SongLinesProps {
    info: InfoLayout;
    track: CatalogTrack;
    timeText: string;
    accent: string;
    glow: string;
    measure: TextMeasure;
    hitSize: number;
    songHidden?: boolean;
    barsMoving?: boolean;
    favourite?: boolean;
    onFavourite?: () => void;
    origin?: string | null;
}

/** 歌名（一行或者兩行；歌單開住時亦用，T-037） */
export const SongTitle = ({ x, fit, title }: { x: number; fit: SongFit; title: string }) => (
    <text
        data-part="song-title"
        className="info-song"
        fontSize={fit.size}
        // 兩行之間冇空格、「…」截走咗嘅字：讀屏讀成個歌名（B-072 ①）
        aria-label={title}
    >
        {fit.rows.map((row, index) => (
            <tspan key={index} x={x} y={px(row.y)}>
                {row.text}
            </tspan>
        ))}
    </text>
);

/**
 * 歌名（縮字 → 兩行 → 「…」，FR-036、D51）、心形掣（US-010）、「第 nn 首 · m:ss」；
 * Favourites 碟加一行原本嗰隻碟（D19）。單曲有簡介（D201）：簡介喺歌名下面，「第 nn 首」行同原本嗰隻碟向下移一行
 */
export const SongLines = (props: SongLinesProps) => {
    const { info, track, timeText, accent, measure, origin = null } = props;
    const { song, track: line } = info;
    const note = noteOf(track);
    const lineY = note ? line.y + info.note.pitch : line.y;
    // 只喺歌名、版面或者量字函數（字體載入完）變先重新 fit：播放進度每秒更新都唔使重新量（backlog B-056 ①）
    const fit = useMemo(
        () => fitSongTitle(track.title, info, measure),
        [track.title, info, measure],
    );
    return (
        <>
            <EqBars
                bars={info.bars}
                accent={accent}
                top={fit.top}
                moving={props.barsMoving ?? false}
            />
            <SongTitle x={song.x} fit={fit} title={track.title} />
            <FavouriteHeart
                info={info}
                at={fit.heart}
                hitSize={props.hitSize}
                favourite={props.favourite ?? false}
                glow={props.glow}
                hidden={props.songHidden ?? false}
                onPress={props.onFavourite}
            />
            {note && <SongNote info={info} text={note} y={info.note.y} measure={measure} />}
            <text
                data-part="track-line"
                className="info-track"
                x={line.x}
                y={lineY}
                fontSize={line.size}
                letterSpacing={line.spacing}
            >
                {t('track.position', { no: padTrackNumber(track.no), time: timeText })}
            </text>
            {origin && <SongOrigin info={info} text={origin} y={lineY + info.origin.belowTrack} />}
        </>
    );
};
