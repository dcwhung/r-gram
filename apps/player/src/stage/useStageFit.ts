import { useSyncExternalStore } from 'react';
import { fitSplitStage } from './fitSplitStage';
import { fitStage, type StageFit } from './fitStage';
import { listenViewport } from './viewportEvents';
import { viewportKey } from './viewportHeight';

/**
 * 跟住 viewport 大細同安全區計舞台縮放。快照係字串（viewportKey），再計返 fit；
 * 主畫面 app 嘅高度用全螢幕（stage/viewportHeight.ts），iOS 跳嚟跳去嘅 innerHeight 唔會令舞台跟住跳。
 * `split` = Duo 打開・橫舞台（1080 × 755，fitSplitStage；CR-030 T-091f）
 */
export const useStageFit = (split = false): StageFit => {
    const key = useSyncExternalStore(listenViewport, viewportKey);
    const [width = 0, height = 0, top = 0, bottom = 0] = key.split(' ').map(Number);
    return (split ? fitSplitStage : fitStage)(width, height, { top, bottom });
};
