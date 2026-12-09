/*
 * D1 結果嘅行型別（audit A-019）：單句用 `.all<T>()`／`.first<T>()`；`db.batch()` 只得一個泛型而每句嘅行唔同，
 * 就用 rowsOf<T>() 逐句講明。同泛型一樣係信任 schema（D1 CHECK 守住），但集中喺 query 隔籬，唔散落各處斷言
 */
export const rowsOf = <T>(result: D1Result | undefined): T[] => (result?.results ?? []) as T[];
