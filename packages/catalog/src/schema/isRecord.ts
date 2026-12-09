/* 未知 JSON 值係咪一個物件（唔計 null、array）：驗形狀嘅第一步，播放端、Worker、validator 共用（audit A-013） */
export type Fields = Record<string, unknown>;

export const isRecord = (value: unknown): value is Fields =>
    typeof value === 'object' && value !== null && !Array.isArray(value);
