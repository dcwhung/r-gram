import type { CSSProperties } from 'react';

/*
 * CSS 自訂屬性（`--x`）做 React style（A-022）：React 嘅 CSSProperties 冇 `--*` key，以前每處都 `as CSSProperties`，
 * 打錯 key（漏咗 `--`）或者值唔係字串／數字都過到。呢度 key 限 `--` 開頭、值限字串或數字，斷言只喺呢度做一次。
 * 數字照 React 嘅規矩原樣變字串（自訂屬性唔會自動加 px）。同普通 style 一齊用：`{ ...cssVars({...}), transform }`。
 */
export type CssVarName = `--${string}`;

export const cssVars = (vars: Readonly<Record<CssVarName, string | number>>): CSSProperties =>
    vars as CSSProperties;
