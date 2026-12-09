import { MINI_ICON, type MiniView } from '../../app/miniView';
import { DISC_STYLE } from '../disc/discStyle';
import { swapView } from './swapView';
import { type MachineSwap, SWAP_PHASE } from './useMachineSwap';

const MINI: MiniView = {
    shown: true,
    trackId: 'track-1',
    title: '下一位參賽者',
    trackNo: 1,
    albumTitle: '碟名',
    albumYear: 2004,
    paused: false,
    ended: false,
    failed: false,
    armPose: 'playing',
    spinning: true,
    accent: '#2f8f57',
    glow: '#24f96f',
    coverUrl: null,
    thumbUrl: null,
    face: 'cover',
    discStyle: DISC_STYLE.VINYL_LABEL,
    identity: null,
    icon: MINI_ICON.PLAYING,
    iconColour: '#2f8f57',
    origin: {
        accent: '#2f8f57',
        coverUrl: null,
        thumbUrl: null,
        discStyle: DISC_STYLE.VINYL_LABEL,
        identity: null,
    },
};

const swap = (phase: MachineSwap['phase']): MachineSwap => ({
    phase,
    closed: false,
    heldAlbumId: null,
});

const HOLDING = { armHidden: true, songHidden: true, spinning: false, mini: MINI };
const BACK = {
    armHidden: false,
    songHidden: false,
    spinning: true,
    mini: { ...MINI, shown: false },
};

/* T-127（D142）：過場期間點樣顯示（設計稿第 22 版補一 scene() 嘅 mini、armfade、songfade） */
describe('swapView', () => {
    it('should leave the view as it is when nothing moves', () => {
        expect(swapView(BACK, swap(SWAP_PHASE.STILL))).toBe(BACK);
    });

    // 去細唱片機：縮緊嘅係替身；真嘅細唱片機（連唱臂）縮到位先出現
    it('should keep the mini turntable away while the machine shrinks into it', () => {
        const view = swapView(HOLDING, swap(SWAP_PHASE.SHRINKING));
        expect(view.mini).toMatchObject({ shown: false, spinning: false });
        expect(view.armHidden).toBe(true);
    });

    // 返去：放大完先淡入唱臂同左上歌名；播緊嘅碟照轉（設計稿：細唱片機同放大緊嘅唱片機嘅碟都轉）
    it('should keep the tonearm and the song away while the machine grows back', () => {
        expect(swapView(BACK, swap(SWAP_PHASE.GROWING))).toMatchObject({
            armHidden: true,
            songHidden: true,
            spinning: true,
            mini: { shown: false },
        });
    });

    it('should not touch a view without a mini turntable', () => {
        const view = swapView({ ...HOLDING, mini: null }, swap(SWAP_PHASE.SHRINKING));
        expect(view.mini).toBeNull();
    });
});
