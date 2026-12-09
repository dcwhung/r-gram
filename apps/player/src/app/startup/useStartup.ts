import type { CatalogDocument } from '@r-gram/catalog';
import { useEffect, useMemo, useReducer, useState } from 'react';
import type { CoverVariants } from '../../catalog/coverVariants';
import type { CatalogLoadResult } from '../../catalog/loader';
import type { StartupDeps } from './startupDeps';
import {
    INITIAL_STARTUP,
    type StartupAction,
    startupPhase,
    type StartupPhase,
    startupProgress,
    startupReducer,
    type StartupState,
} from './startupState';
import { preloadCoverUrl } from './startupTasks';

export interface Startup {
    catalog: CatalogDocument | null;
    phase: StartupPhase;
    /** 0–1 */
    progress: number;
    /** 冇 catalog 時再載一次 */
    retry: () => void;
    /** 封面一項做完（攞到、失敗、逾時、冇封面都係） */
    coverSettled: () => void;
}

/** 萬一 loader reject（照講唔會）：catalog 當攞唔到，Preload 出錯誤同重試掣，唔會卡住（B-075 ⑤） */
const CATALOG_REJECTED: CatalogLoadResult = { status: 'unavailable', failure: 'network' };

/**
 * 開始跑一件照講永遠 resolve 嘅工作；萬一 reject 就當 `fallback`（B-075 ⑤：總 catch）。hook 拆走之後嘅結果唔要
 */
const settleWith = <T>(work: () => Promise<T>, done: (value: T) => void, fallback: T) => {
    let live = true;
    void work()
        .catch(() => fallback)
        .then((value) => {
            if (live) done(value);
        });
    return () => {
        live = false;
    };
};

type StartupDispatch = (action: StartupAction) => void;

/** 字體一開始就載；catalog 喺 loading 時載（重試 = status 由 unavailable 變返 loading，attempt 加一） */
const useLoads = (deps: StartupDeps, state: StartupState, dispatch: StartupDispatch): void => {
    const { catalogStatus, attempt } = state;
    useEffect(
        () => settleWith(deps.loadFonts, () => dispatch({ type: 'fontsSettled' }), undefined),
        [deps, dispatch],
    );
    useEffect(() => {
        if (catalogStatus !== 'loading') return undefined;
        return settleWith(
            deps.loadCatalog,
            (result) => dispatch({ type: 'catalogLoaded', result }),
            CATALOG_REJECTED,
        );
    }, [deps, dispatch, catalogStatus, attempt]);
};

/**
 * 開 app 載入（Functional Spec US-001、FR-001）：字體一開始就載；catalog 一開始載，重試再載。
 * 封面要等 catalog 同揀好嘅封面，由 useCoverPreload 做。
 */
export const useStartup = (deps: StartupDeps): Startup => {
    const [state, dispatch] = useReducer(startupReducer, INITIAL_STARTUP);
    useLoads(deps, state, dispatch);
    // 固定嘅函數：useCoverPreload 嘅 effect 靠佢唔變先唔會重覆預載
    const actions = useMemo(
        () => ({
            retry: () => dispatch({ type: 'retry' }),
            coverSettled: () => dispatch({ type: 'coverSettled' }),
        }),
        [],
    );
    return {
        catalog: state.catalog,
        phase: startupPhase(state),
        progress: startupProgress(state),
        ...actions,
    };
};

/**
 * 預載當前專輯封面（CR-005 D56：第一隻碟今次開 app 揀中嗰張）。catalog 到咗先做；冇封面即刻當完成。
 */
export const useCoverPreload = (
    catalog: CatalogDocument | null,
    covers: CoverVariants,
    deps: StartupDeps,
    onSettled: () => void,
): void => {
    const url = catalog ? preloadCoverUrl(catalog, covers) : undefined;
    useEffect(() => {
        if (url === undefined) return undefined;
        return settleWith(
            () => (url ? deps.loadImage(url) : Promise.resolve(false)),
            onSettled,
            false,
        );
    }, [url, deps, onSettled]);
};

/** 主頁紋理畫好未（U-34）：冇 `warmTextures` 當畫好 */
export const useTexturesReady = (warm: StartupDeps['warmTextures']): boolean => {
    const [ready, setReady] = useState(!warm);
    useEffect(() => (warm ? settleWith(warm, () => setReady(true), undefined) : undefined), [warm]);
    return ready;
};
