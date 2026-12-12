/*
 * 歌書要顯示乜（純函數；Functional Spec CR-002「歌書」、D24；Technical Spec「場景狀態機」overlay）：
 * 只喺歌書開住、而且有歌（左上嗰首：播緊、暫停緊或者播完未放低）先有。歌書開住時換咗歌（自動下一首）就跟新嗰首。
 */
import {
    type CatalogDocument,
    type CatalogTrack,
    mediaUrl,
    type TrackCredits,
} from '@r-gram/catalog';
import { noteOf } from '../components/info-block/noteLine';
import type { StageState } from './stageReducer';

export interface BookletView {
    trackId: string;
    /** 歌名（歌書嘅無障礙名） */
    title: string;
    /** 曲詞編監；冇 = null（四項都冇） */
    credits: TrackCredits | null;
    /** 歌詞檔（API-072）；冇歌詞 = null（T-082） */
    lyricsUrl: string | null;
}

export const bookletView = (
    document: CatalogDocument,
    stage: StageState,
    track: CatalogTrack | null,
): BookletView | null =>
    stage.overlay === 'booklet' && track
        ? {
              trackId: track.id,
              title: track.title,
              credits: track.credits,
              lyricsUrl: track.lyrics ? mediaUrl(document.lyricsBase, track.lyrics) : null,
          }
        : null;

/**
 * D203（B-129）：左上同時有簡介同原本嗰隻碟（Favourites 單曲有簡介：「第 nn 首」行移低咗，原本嗰隻碟喺 442）
 * 先將曲詞編監成組向下移一行；其他歌照舊。跟左上資訊用嘅同一份值（`track`、`origin`），兩邊一定一致
 */
export const creditsLowered = ({
    track,
    origin,
}: {
    track: Pick<CatalogTrack, 'note'> | null;
    origin: string | null;
}): boolean => track !== null && Boolean(origin) && noteOf(track) !== null;

/**
 * 左上有「原本嗰隻碟」一行（Favourites 單曲，有冇簡介都係；同 SongLines 一樣睇 `origin`）：HomeView 歌書歌詞讓開佢
 *（CUI-0004）。曲詞編監照舊淨跟 creditsLowered()（手機、Duo 唔變）
 */
export const hasOriginLine = ({
    track,
    origin,
}: {
    track: Pick<CatalogTrack, 'note'> | null;
    origin: string | null;
}): boolean => track !== null && Boolean(origin);

/** D201：左上有單曲簡介（「第 nn 首」行移低一行）；HomeView 歌書歌詞讓開佢（W-176） */
export const hasIntroNote = ({ track }: { track: Pick<CatalogTrack, 'note'> | null }): boolean =>
    track !== null && noteOf(track) !== null;
