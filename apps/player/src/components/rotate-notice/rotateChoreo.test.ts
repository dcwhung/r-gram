import { MOTION } from '../../config/motion';
import { changeSteps, restoreSteps, unloadSteps } from './rotateChoreo';

const { needleDropMs, tonearmMs, discChangeMs, rotateSlotFrameMs } = MOTION.scene;

describe('changeSteps', () => {
    it('should lift the needle, park the arm, slide the old disc out and the new disc in, then drop the needle', () => {
        const steps = changeSteps({ hasPrevious: true, reduceMotion: false, pose: 'playing' });
        const park = needleDropMs;
        const out = park + tonearmMs;
        const swap = out + discChangeMs;
        const centre = swap + rotateSlotFrameMs;
        expect(steps).toEqual([
            { at: 0, patch: { pose: 'lifted', textOut: true } },
            { at: park, patch: { pose: 'parked' } },
            { at: out, patch: { slot: 'left' } },
            { at: swap, patch: { slot: 'right' }, swap: true },
            { at: centre, patch: { slot: 'centre' } },
            { at: centre + discChangeMs, patch: { pose: 'playing', textOut: false } },
        ]);
    });

    it('should start from the disc sliding in when nothing was shown before', () => {
        const steps = changeSteps({ hasPrevious: false, reduceMotion: false, pose: 'lifted' });
        expect(steps[0]).toEqual({ at: 0, patch: { slot: 'right', textOut: true }, swap: true });
        expect(steps.at(-1)).toEqual({
            at: rotateSlotFrameMs + discChangeMs,
            patch: { pose: 'lifted', textOut: false },
        });
    });

    it('should do everything at once when motion is reduced', () => {
        expect(changeSteps({ hasPrevious: true, reduceMotion: true, pose: 'playing' })).toEqual([
            { at: 0, patch: { pose: 'playing', slot: 'centre', textOut: false }, swap: true },
        ]);
    });

    it('should keep the steps in time order', () => {
        const times = changeSteps({ hasPrevious: true, reduceMotion: false, pose: 'parked' }).map(
            (s) => s.at,
        );
        expect([...times].sort((a, b) => a - b)).toEqual(times);
    });
});

describe('restoreSteps', () => {
    it('should slide the disc back in, bring the text back, then settle the arm', () => {
        expect(restoreSteps({ reduceMotion: false, pose: 'playing' })).toEqual([
            { at: 0, patch: { slot: 'centre', textOut: false } },
            { at: discChangeMs, patch: { pose: 'playing' } },
        ]);
    });

    it('should settle at once when motion is reduced', () => {
        expect(restoreSteps({ reduceMotion: true, pose: 'lifted' })).toEqual([
            { at: 0, patch: { pose: 'lifted', slot: 'centre', textOut: false } },
        ]);
    });
});

describe('unloadSteps', () => {
    it('should lift, park, slide the disc away, then clear the info', () => {
        const steps = unloadSteps(false);
        expect(steps.at(-1)).toEqual({
            at: needleDropMs + tonearmMs + discChangeMs,
            patch: { textOut: false },
            clear: true,
        });
    });
});
