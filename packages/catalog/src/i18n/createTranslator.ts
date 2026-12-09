/*
 * 型別安全嘅 `t(key, params)`（audit A-006：播放端同管理端之前各有一份逐字一樣嘅）：
 * key 打錯、參數漏咗或者名打錯 = 編譯錯。每個 app 只留自己嘅語言檔同一行 `createTranslator(zhHant)`
 */
import { fillMessage, type MessageParams } from './fillMessage';

/** 將巢狀字典展平成 `favourites.title` 呢類 key */
export type LeafKeys<T, Prefix extends string = ''> = {
    [K in keyof T & string]: T[K] extends string
        ? `${Prefix}${K}`
        : LeafKeys<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** `a.b.c` → 字典入面嗰句（字面型別） */
type MessageAt<T, K extends string> = K extends `${infer Head}.${infer Rest}`
    ? Head extends keyof T
        ? MessageAt<T[Head], Rest>
        : never
    : K extends keyof T
      ? T[K]
      : never;

/** 一句入面所有 `{名}` */
type ParamNames<S> = S extends `${string}{${infer Name}}${infer Rest}`
    ? Name | ParamNames<Rest>
    : never;

type ParamValue = string | number;

/** 呢個 key 要嘅參數：冇 `{名}` 就唔收第二個參數；有就一定要畀齊 */
export type ParamArgs<M, K extends string> = [ParamNames<MessageAt<M, K>>] extends [never]
    ? []
    : [params: Record<ParamNames<MessageAt<M, K>>, ParamValue>];

export type Translator<M> = <K extends LeafKeys<M>>(key: K, ...params: ParamArgs<M, K>) => string;

/** key 唔係一句（中途斷咗）= TypeError（型別已擋；runtime 嘅最後一道） */
const lookup = (messages: unknown, key: string): string =>
    key
        .split('.')
        .reduce<unknown>(
            (node, part) => (node as Record<string, unknown>)[part],
            messages,
        ) as string;

/** 型別已保證參數齊；runtime 遇到冇畀嘅參數會原樣保留佔位符 */
export const createTranslator =
    <M extends object>(messages: M): Translator<M> =>
    (key, ...[params]) =>
        fillMessage(lookup(messages, key), (params ?? {}) as MessageParams);
