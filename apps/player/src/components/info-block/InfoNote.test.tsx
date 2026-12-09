import type { CatalogAlbum, CatalogTrack } from '@r-gram/catalog';
import { render } from '@testing-library/react';
import { makeAlbum } from '../../catalog/testing/catalogFixtures';
import { hitSizeUnits } from '../../stage/geometry';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { estimateTextWidth } from '../../utils/textMeasure';
import { InfoBlock } from './InfoBlock';

const album: CatalogAlbum = { ...makeAlbum('singles', ['singles/04.m4a']), category: 'single' };
const track = (note: string | null | undefined): CatalogTrack => ({
    ...(album.tracks[0] as CatalogTrack),
    no: 4,
    title: '心照一生',
    ...(note === undefined ? {} : { note }),
});
const NOTE = '電影主題曲';
const INFO = PHONE_LAYOUT.info;

const renderInfo = (props: Partial<Parameters<typeof InfoBlock>[0]> = {}) => {
    const { container } = render(
        <svg>
            <InfoBlock
                info={INFO}
                album={album}
                track={track(NOTE)}
                timeText="0:41"
                accent="#77777a"
                glow="#b8b8b8"
                measure={estimateTextWidth}
                hitSize={hitSizeUnits(PHONE_LAYOUT)}
                {...props}
            />
        </svg>,
    );
    return (name: string) => container.querySelector(`[data-part="${name}"]`);
};

/* T-159（Functional Spec D201、D202；設計稿第 26 版補一 #noteGrid）：左上嘅單曲簡介 */
describe('InfoBlock single note', () => {
    // 用戶揀 B：簡介喺歌名下面（y 368、字級 24、字距 1、soft），「第 nn 首」行向下移 38
    it('should put the note under the song title and move the track line down', () => {
        const part = renderInfo();
        const note = part('song-note');
        expect(note).toHaveTextContent(NOTE);
        expect(note).toHaveAttribute('class', 'info-note');
        expect(note).toHaveAttribute('x', '74');
        expect(note).toHaveAttribute('y', '368');
        expect(note).toHaveAttribute('font-size', '24');
        expect(note).toHaveAttribute('letter-spacing', '1');
        expect(part('track-line')).toHaveAttribute('y', '406');
    });

    it.each([undefined, null, '  '])('should look as before when the note is %o', (note) => {
        const part = renderInfo({ track: track(note) });
        expect(part('song-note')).toBeNull();
        expect(part('track-line')).toHaveAttribute('y', '368');
    });

    // FR-036：太長截斷加「…」，唔過唱臂泊位（歌名右界）
    it('should cut a long note before the parked tonearm', () => {
        const long = '一'.repeat(40);
        const text = renderInfo({ track: track(long) })('song-note')?.textContent ?? '';
        expect(text.endsWith('…')).toBe(true);
        const width = estimateTextWidth(text, {
            family: 'mixed',
            size: 24,
            weight: 400,
            spacing: 1,
        });
        expect(INFO.note.x + width).toBeLessThanOrEqual(INFO.song.maxRight);
    });

    // D202：Favourites 碟 = 歌名、簡介、「第 nn 首」、原本嘅碟
    it('should keep the original album under the track line on the Favourites disc', () => {
        const part = renderInfo({ origin: '單曲 · 2019' });
        expect(part('track-line')).toHaveAttribute('y', '406');
        expect(part('song-origin')).toHaveAttribute('y', String(406 + INFO.origin.belowTrack));
    });

    // 歌書開住：暗層上面轉白字，簡介照出（同主頁一樣）
    it('should show the note on the dark booklet layer too', () => {
        const part = renderInfo({ dark: true });
        expect(part('info')).toHaveClass('info--dark');
        expect(part('song-note')).toHaveTextContent(NOTE);
    });

    // 弧線歌單：揀中嗰首嘅簡介喺歌名下面（y 368）
    it('should show the focused song note in the arc list', () => {
        const part = renderInfo({ listOpen: true, listTrack: track(NOTE) });
        expect(part('song-note')).toHaveAttribute('y', '368');
        expect(part('song-note')).toHaveTextContent(NOTE);
    });

    it('should show no note in the arc list for a song without one', () => {
        expect(renderInfo({ listOpen: true, listTrack: track(null) })('song-note')).toBeNull();
    });

    // D202：Favourites 弧線歌單 = 原本嘅碟（368）下面一行（406）
    it('should put the note under the original album in the Favourites arc list', () => {
        const part = renderInfo({ listOpen: true, listTrack: track(NOTE), origin: '單曲 · 2019' });
        expect(part('song-origin')).toHaveAttribute('y', '368');
        expect(part('song-note')).toHaveAttribute('y', '406');
    });
});
