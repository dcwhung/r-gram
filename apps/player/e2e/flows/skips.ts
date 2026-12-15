/*
 * 流程喺邊啲裝置唔行（同理由）。手機打橫：「請打直」蓋住成個舞台（設計如此，T-039），冇嘢㩒得。
 * 電腦冇手指：流程照行，手勢用滑鼠（gestures.ts）。
 */
import type { E2eDevice } from '../projects';
import { test } from '../fixtures/test';

export const ROTATE_SKIP_REASON = '「請打直」蓋住成個舞台（T-039）：打橫手機冇流程可以行';

/** 「請打直」嘅裝置：成個流程 skip */
export const skipUnlessInteractive = (device: E2eDevice) =>
    test.skip(device.stageMode === 'rotate', ROTATE_SKIP_REASON);
