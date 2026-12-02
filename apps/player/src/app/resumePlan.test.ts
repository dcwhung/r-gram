import { FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { withFavourites } from '../favourites/favouritesAlbum';
import type { ResumeRecord } from '../playback/resume';
import { resumePlan } from './resumePlan';

const record = (albumId: string, trackId: string): ResumeRecord => ({
    albumId,
    trackId,
    positionSec: 12,
    durationSec: 100,
    source: albumId === FAVOURITES_ALBUM_ID ? 'favourites' : 'album',
});

const withFavouritesOf = (...trackIds: string[]) =>
    withFavourites(
        sampleDocument(),
        trackIds.map((trackId, index) => ({ trackId, addedAt: index + 1 })),
    );

/* Functional Spec D12、US-002（CR-007 D76 嘅講法）；backlog B-034、B-080 ④ */
describe('resumePlan', () => {
    it('should go back to the saved disc and track', () => {
        const plan = resumePlan(withFavouritesOf(), record('apollo-18', 'apollo-18-03'));
        expect(plan).toEqual({
            albumId: 'apollo-18',
            trackId: 'apollo-18-03',
            previousAlbumId: null,
        });
    });

    it('should open nothing special without a record', () => {
        expect(resumePlan(withFavouritesOf(), null)).toBeNull();
    });

    // D76：專輯都冇咗 = 同第一次開 app 一樣
    it('should give no plan when the disc is no longer in the catalogue', () => {
        expect(resumePlan(withFavouritesOf(), record('gone', 'gone-01'))).toBeNull();
    });

    // D76：上次嘅歌已經被移除 = 返到嗰張專輯、未揀歌
    it('should open the disc with no track chosen when the track is gone', () => {
        const plan = resumePlan(withFavouritesOf(), record('room', 'room-07'));
        expect(plan).toEqual({ albumId: 'room', trackId: null, previousAlbumId: null });
    });

    it('should not choose a track that has no audio any more', () => {
        const plan = resumePlan(withFavouritesOf(), record('apollo-18', 'apollo-18-02'));
        expect(plan).toEqual({ albumId: 'apollo-18', trackId: null, previousAlbumId: null });
    });

    // B-034：開 app 停喺 Favourites 碟時 ♥ 要返得去一隻真專輯：首歌原本嗰隻碟
    it('should go back to the Favourites disc with the track disc as the one ♥ returns to', () => {
        const plan = resumePlan(
            withFavouritesOf('room-01'),
            record(FAVOURITES_ALBUM_ID, 'room-01'),
        );
        expect(plan).toEqual({
            albumId: FAVOURITES_ALBUM_ID,
            trackId: 'room-01',
            previousAlbumId: 'room',
        });
    });

    it('should open the Favourites disc with no track when that track is no longer a favourite', () => {
        const plan = resumePlan(
            withFavouritesOf('room-01'),
            record(FAVOURITES_ALBUM_ID, 'apollo-18-01'),
        );
        expect(plan).toEqual({
            albumId: FAVOURITES_ALBUM_ID,
            trackId: null,
            previousAlbumId: 'apollo-18',
        });
    });

    it('should fall back to the first disc when the Favourites disc is empty', () => {
        expect(resumePlan(withFavouritesOf(), record(FAVOURITES_ALBUM_ID, 'room-01'))).toBeNull();
    });

    it('should return ♥ to the first disc when the favourite track was deleted', () => {
        const plan = resumePlan(
            withFavouritesOf('room-01'),
            record(FAVOURITES_ALBUM_ID, 'gone-01'),
        );
        expect(plan).toEqual({
            albumId: FAVOURITES_ALBUM_ID,
            trackId: null,
            previousAlbumId: 'apollo-18',
        });
    });
});
