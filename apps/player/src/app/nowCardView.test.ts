import { type LidCardMode, lidCardMode, nextCardPhase, type NowCardStep } from './nowCardView';

/*
 * T-167c（Duo 設計稿 打開・直 nowCard()、infoParts()、setWheel()、閂歌書 cardFresh）：
 * 播緊、暫停時機蓋用歌資訊卡；揀碟、拎住另一隻碟、歌書、歌單用返原本左上排法
 */
type ModeSource = Parameters<typeof lidCardMode>[0];

const source = (overrides: Partial<ModeSource> = {}): ModeSource => ({
    loaded: true,
    holding: false,
    listOpen: false,
    booklet: false,
    dialOpen: false,
    ...overrides,
});

describe('lidCardMode', () => {
    it('should show the card while a song of this disc is loaded', () => {
        expect(lidCardMode(source())).toBe('card');
    });

    it('should not show a card when nothing is loaded', () => {
        expect(lidCardMode(source({ loaded: false }))).toBe('off');
    });

    it.each<[string, Partial<ModeSource>, LidCardMode]>([
        ['the arc list is open', { listOpen: true }, 'off'],
        ['the booklet is open', { booklet: true }, 'booklet'],
        ['the dial is open', { dialOpen: true }, 'dial'],
        ['holding another disc', { holding: true }, 'off'],
        ['turning to another disc with the dial open', { holding: true, dialOpen: true }, 'dial'],
    ])('should use the original top-left layout when %s', (_name, overrides, mode) => {
        expect(lidCardMode(source(overrides))).toBe(mode);
    });
});

const step = (mode: LidCardMode, phase: NowCardStep['phase']): NowCardStep => ({ mode, phase });

describe('nextCardPhase', () => {
    it('should show the card at once on the first render (no entrance)', () => {
        expect(nextCardPhase(step('off', null), 'card')).toBe('shown');
    });

    // setWheel(true)：打開字母盤 = 舊卡淡出落（cardOut）
    it('should let the shown card leave when the dial opens', () => {
        expect(nextCardPhase(step('card', 'shown'), 'dial')).toBe('out');
        expect(nextCardPhase(step('card', 'in'), 'dial')).toBe('out');
    });

    it('should keep the leaving card while the dial stays open', () => {
        expect(nextCardPhase(step('dial', 'out'), 'dial')).toBe('out');
    });

    // 拎住另一隻碟時開字母盤：之前冇卡，冇嘢淡出
    it('should not draw a leaving card when there was no card before the dial', () => {
        expect(nextCardPhase(step('off', null), 'dial')).toBeNull();
    });

    // setWheel(false)：收字母盤 = 卡入場（cardIn）
    it('should bring the card in when the dial closes', () => {
        expect(nextCardPhase(step('dial', 'out'), 'card')).toBe('in');
    });

    // 閂歌書：碟名 veilIn、歌資訊卡 cardIn
    it('should bring the card in when the booklet closes', () => {
        expect(nextCardPhase(step('booklet', null), 'card')).toBe('in');
    });

    // 返去大唱片機、收弧線歌單：冇 cardIn（歌名嗰部分照舊用 chromeFade）
    it('should show the card without an entrance when coming back from another disc or the list', () => {
        expect(nextCardPhase(step('off', null), 'card')).toBe('shown');
    });

    it('should keep the entrance class while the card stays', () => {
        expect(nextCardPhase(step('card', 'in'), 'card')).toBe('in');
        expect(nextCardPhase(step('card', 'shown'), 'card')).toBe('shown');
    });

    it.each<LidCardMode>(['off', 'booklet'])('should drop the card in %s mode', (mode) => {
        expect(nextCardPhase(step('card', 'shown'), mode)).toBeNull();
    });
});
