/*
 * 曲詞編監四個欄（D1 嘅 composer / lyricist / arranger / producer）→ `TrackCredits`。
 * 逐欄砌（唔使 `as unknown as`）；歌曲 API（tracks/rows.ts）同生成 catalog（catalog/buildDocument.ts）共用（audit A-018）
 */
import type { CreditField, TrackCredits } from '@r-gram/catalog';

export type CreditColumns = Readonly<Record<CreditField, string | null>>;

type CleanValue = (value: string | null) => string | null;

const asIs: CleanValue = (value) => value;

/** clean：每個值先經佢（生成 catalog 時「空白轉 null」）；冇畀 = 原樣 */
export const creditsOf = (row: CreditColumns, clean: CleanValue = asIs): TrackCredits => ({
    composer: clean(row.composer),
    lyricist: clean(row.lyricist),
    arranger: clean(row.arranger),
    producer: clean(row.producer),
});
