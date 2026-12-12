import { DUO_OPEN_PORTRAIT } from '../../stage/layouts/duoOpenPortrait';
import type { TextMeasure } from '../../utils/textMeasure';
import { nowCardFit } from './nowCardFit';

/*
 * T-167c：機蓋歌資訊卡嘅排位（Duo 設計稿 nowCard()；NOW_CARD = DUO_OPEN_PORTRAIT.nowCard）。
 * 數字對住設計稿：專輯圖頂 = centreY − cover / 2；右邊由 x + cover + gap 起；歌名基線 = centreY − blockUp + songGap
 */
const { nowCard: card, info } = DUO_OPEN_PORTRAIT;

/** 每個字一樣闊（= 字級），計數易睇 */
const perChar: TextMeasure = (text, { size }) => Array.from(text).length * size;

const fit = (title: string) => nowCardFit(card, info, title, perChar);

describe('nowCardFit frame', () => {
    it('should put the square cover on the left, centred on the card line', () => {
        expect(fit('我永遠記得').cover).toEqual({ x: 74, y: 340, size: 280 });
    });

    it('should start the text block after the cover and the gap, up to the right edge', () => {
        expect(fit('我永遠記得').text).toEqual({ x: 398, width: 608 });
    });

    it('should place the song line, the status line and the progress line', () => {
        const { songY, metaY, progressY } = fit('我永遠記得');
        expect(songY).toBe(514);
        expect(metaY).toBe(568);
        expect(progressY).toBe(608);
    });

    // 音量條：x = 右邊起點 + i × eqPitch，腳企喺歌名基線，闊 10、高 44 × level、rx 2
    it('should stand the three bars on the song baseline', () => {
        const { bars } = fit('我永遠記得');
        expect(bars).toEqual({
            ...info.bars,
            x: 398,
            step: 16,
            width: 10,
            height: 44,
            corner: 2,
            lift: 0,
        });
    });
});

describe('nowCardFit song title', () => {
    // 歌名 x = 右邊起點 + 3 條 × eqPitch + eqGap；可用闊度 = right − 歌名 x − heartRoom = 462
    it('should keep a short title at 66 after the bars', () => {
        expect(fit('我永遠記得').title).toEqual({ x: 464, size: 66, text: '我永遠記得' });
    });

    it('should shrink a longer title in steps of 2 until it fits', () => {
        // 8 字：58 × 8 = 464 > 462，56 × 8 = 448
        expect(fit('一二三四五六七八').title).toMatchObject({ size: 56, text: '一二三四五六七八' });
    });

    // 設計稿：最細 44 都放唔落 = breakAt(歌名, 44, 可用闊度 − 44)[0] + '…'
    it('should cut a title that does not fit at 44 and end it with an ellipsis', () => {
        expect(fit('歌名較長嘅示範要縮細啲字先放得落').title).toMatchObject({
            size: 44,
            text: '歌名較長嘅示範要縮…',
        });
    });

    it('should not cut an English word in the middle', () => {
        expect(fit('Hello World Again Forever').title.text).toBe('Hello…');
    });

    // 心形：歌名尾 + heartGap 46；中心比基線高 size × heart.rise
    it('should follow the end of the shown title with the heart', () => {
        const { heart, title } = fit('我永遠記得');
        expect(heart.x).toBe(464 + 5 * 66 + 46);
        expect(heart.y).toBeCloseTo(514 - 66 * info.heart.rise, 5);
        expect(fit('歌名較長嘅示範要縮細啲字先放得落').heart.x).toBe(464 + 10 * 44 + 46);
        expect(title.size).toBe(66);
    });
});
