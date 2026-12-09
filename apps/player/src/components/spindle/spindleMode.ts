/** 唱片夾／唱片壓碟嘅狀態：未揀歌（play：播第一首）｜歌單入面｜播緊｜暫停（包括熄電視之後） */
export type SpindleMode = 'idle' | 'list' | 'playing' | 'paused';

/** 㩒落會播嘅歌（B-088 ③；讀屏用）：碟名、歌號、歌名。播緊（㩒 = 暫停）或者冇歌播得 = null */
export interface SpindleTarget {
    album: string;
    no: number;
    title: string;
}
