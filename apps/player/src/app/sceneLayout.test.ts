import { PHONE_LAYOUT } from '../stage/layouts';
import { DUO_OPEN_PORTRAIT } from '../stage/layouts/duoOpenPortrait';
import { DUO_PANE } from '../stage/layouts/duoPane';
import { SPLIT_PRELOAD } from '../stage/layouts/duoSplit';
import { SQUARE } from '../stage/layouts/square';
import { preloadLayout, sceneLayout } from './sceneLayout';

/* 每個舞台模式揀邊份版面表（T-166c、T-167g；T-093g 加 HomeView `square`） */
describe('sceneLayout', () => {
    it.each([
        ['portrait', PHONE_LAYOUT],
        ['rotate', PHONE_LAYOUT],
        ['closed', DUO_PANE],
        ['openPortrait', DUO_OPEN_PORTRAIT],
        ['square', SQUARE],
    ] as const)('should give the %s stage its table', (mode, layout) => {
        expect(sceneLayout(mode)).toBe(layout);
    });
});

describe('preloadLayout', () => {
    it.each([
        ['portrait', PHONE_LAYOUT.preload],
        ['closed', DUO_PANE.preload],
        ['split', SPLIT_PRELOAD],
        ['square', SQUARE.preload],
    ] as const)('should give the %s stage its preload', (mode, preload) => {
        expect(preloadLayout(mode)).toBe(preload);
    });
});
