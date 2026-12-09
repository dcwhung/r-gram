/*
 * 重新攞一次 catalog（backlog B-062）：歌詞檔 404 即係手上嗰份 catalog 舊咗（瀏覽器 60 秒 HTTP cache，
 * 或者用緊本機備份），而嗰個檔啱啱被刪。一個 app session 只做一次，結果唔使用：攞到就經 loader 存入本機副本，
 * 下次開 app 用新嗰份（今次唔換畫面上嘅碟，免得播緊、揀緊嘅狀態突然變）。
 */
import { defaultCatalogDeps } from './defaultDeps';
import { type CatalogLoaderDeps, loadCatalog } from './loader';

/** `no-cache`：唔用瀏覽器 cache 住嗰份，帶 ETag 問返 Worker（瀏覽器自己加嘅條件 header 唔使 preflight） */
export const revalidating = (deps: CatalogLoaderDeps): CatalogLoaderDeps => ({
    ...deps,
    fetch: (url, init) => deps.fetch(url, { ...init, cache: 'no-cache' }),
});

/** 第一次叫先載；之後乜都唔做。載入失敗唔理（loader 本身已經永遠 resolve，呢度再保險一次） */
export const createCatalogRefresh = (load: () => Promise<unknown>): (() => void) => {
    let started = false;
    return () => {
        if (started) return;
        started = true;
        void load().catch(() => undefined);
    };
};

export const refreshCatalogOnce = createCatalogRefresh(() =>
    loadCatalog(revalidating(defaultCatalogDeps())),
);
