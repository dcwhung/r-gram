/*
 * 同步：曲目表入面一首歌嘅計劃（Technical Spec「同步嘅設計」步驟 3–5、7）。檔嘅揀法見 trackFiles.ts；
 * `.txt` 要讀：未匯入過、ETag 或者 key 唔同上次、上次用舊規則解析（text_source_etag = ETag + 規則版本，W-076 方案 A），
 * 或者比較第一行嘅對象改咗（info 模式 = 歌名；冇 `info.txt` = 音檔，S-163）；
 * info 模式：`info.txt` 嘅歌名同音檔檔名唔吻合 = TITLE_MISMATCH（只係提示，唔擋）
 */
import type { NumberedFile } from '../scan/scanFiles';
import { titleFromSingleFileName } from '../scan/singleCode';
import { titleFromFileName } from '../scan/titleFromFileName';
import { songTextSourceTag } from '../song-text/rulesVersion';
import { checkOf, type Check } from './checks';
import { titleKey } from './titleKey';
import {
    conflictChecks,
    linkOf,
    noAudioChecks,
    removalOf,
    slotOf,
    type Slot,
    type TrackContext,
} from './trackFiles';
import type { TrackEntry, TrackList } from './trackList';
import type { PendingRemoval, PlannedTrack, SyncTrackState } from './types';

export interface ResolvedTrack {
    track: PlannedTrack;
    removals: PendingRemoval[];
    checks: Check[];
}

interface Linked {
    mvKey: string | null;
    textKey: string | null;
    text: NumberedFile | null;
    removals: PendingRemoval[];
    checks: Check[];
}

/** 有音檔：MV、`.txt` 跟音檔 */
const anchored = (context: TrackContext): Linked => {
    const mv = slotOf(context, 'mv');
    const text = slotOf(context, 'text');
    return {
        mvKey: linkOf(context, 'mv', mv),
        textKey: linkOf(context, 'text', text),
        text: text.file,
        removals: [...removalOf(context, 'mv', mv), ...removalOf(context, 'text', text)],
        checks: [...conflictChecks(context, 'mv'), ...conflictChecks(context, 'text')],
    };
};

/** 冇音檔：D1 嘅 MV、`.txt` 連結唔郁（音檔嘅移除確認先一齊清）；檔唔匯入 */
const unanchored = (context: TrackContext): Linked => ({
    mvKey: context.stored?.mvKey ?? null,
    textKey: context.stored?.textKey ?? null,
    text: null,
    removals: [],
    checks: noAudioChecks(context),
});

/** 比較第一行嘅對象：info 模式 = 歌名；冇 `info.txt` = 音檔 key（改名之後要再比，S-163） */
const compareSourceChanged = (
    list: TrackList,
    title: string,
    audioKey: string | null,
    stored: SyncTrackState,
) => (list.mode === 'info' ? title !== stored.title : audioKey !== stored.audioKey);

const needsRead = (text: NumberedFile, stored: SyncTrackState | undefined, changed: boolean) =>
    !stored ||
    songTextSourceTag(text.etag) !== stored.textSourceEtag ||
    text.key !== stored.textKey ||
    changed;

/** CR-022：單曲嘅年份、序號、簡介（其他類別兩邊都係 null） */
const extrasChanged = (track: Omit<PlannedTrack, 'changed'>, stored: SyncTrackState) =>
    track.year !== (stored.year ?? null) ||
    track.seq !== (stored.seq ?? null) ||
    track.note !== (stored.note ?? null);

const isChanged = (track: Omit<PlannedTrack, 'changed'>, stored: SyncTrackState | undefined) =>
    !stored ||
    track.title !== stored.title ||
    track.audioKey !== stored.audioKey ||
    track.mvKey !== stored.mvKey ||
    track.textKey !== stored.textKey ||
    extrasChanged(track, stored);

const fileTitleOf = (list: TrackList, key: string): string =>
    list.single ? titleFromSingleFileName(key) : titleFromFileName(key);

const audioMismatch = (
    list: TrackList,
    no: number,
    title: string,
    audio: NumberedFile | null,
): Check[] => {
    const other = audio ? fileTitleOf(list, audio.key) : null;
    if (!audio || other === null || titleKey(other) === titleKey(title)) return [];
    return [checkOf('TITLE_MISMATCH', { key: audio.key, no }, { no, title, other })];
};

const titleChecks = (list: TrackList, no: number, title: string, audio: NumberedFile | null) =>
    list.mode === 'info' ? audioMismatch(list, no, title, audio) : [];

const compareTitleOf = (list: TrackList, title: string, audio: NumberedFile | null) => {
    if (list.mode === 'info') return title;
    return audio ? titleFromFileName(audio.key) : null;
};

const extrasOf = ({ year, seq, note }: TrackEntry) => ({
    year: year ?? null,
    seq: seq ?? null,
    note: note ?? null,
});

interface Anchors {
    audio: Slot;
    linked: Linked;
}

const baseOf = (list: TrackList, entry: TrackEntry, context: TrackContext, anchors: Anchors) => {
    const { no, stored } = context;
    const { title } = entry;
    const { audio, linked } = anchors;
    const audioKey = linkOf(context, 'audio', audio);
    const moved = stored ? compareSourceChanged(list, title, audioKey, stored) : true;
    return {
        no,
        trackId: stored?.id ?? null,
        title,
        titleSource: list.mode,
        audioKey,
        mvKey: linked.mvKey,
        textKey: linked.textKey,
        read: linked.text && needsRead(linked.text, stored, moved) ? textSource(linked.text) : null,
        compareTitle: compareTitleOf(list, title, audio.file),
        ...extrasOf(entry),
    };
};

export const planTrack = (
    list: TrackList,
    entry: TrackEntry,
    context: TrackContext,
): ResolvedTrack => {
    const audio = slotOf(context, 'audio');
    const linked = audio.none ? unanchored(context) : anchored(context);
    const base = baseOf(list, entry, context, { audio, linked });
    return {
        track: { ...base, changed: isChanged(base, context.stored) },
        removals: [...removalOf(context, 'audio', audio), ...linked.removals],
        checks: [
            ...conflictChecks(context, 'audio'),
            ...linked.checks,
            ...titleChecks(list, context.no, entry.title, audio.file),
        ],
    };
};

const textSource = ({ key, etag, bytes }: NumberedFile) => ({ key, etag, bytes });
