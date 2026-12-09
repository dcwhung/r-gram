import type { StageLayout } from '../../stage/layouts';
import type { DiscCoverProps } from './DiscCover';

/**
 * 畫碟面要嘅幾何表部分：主頁碟（靜止層嘅光柵大細）、CD 碟芯、黑膠兩款、Favourites 碟嘅 logo（CD 碟面同黑膠圓標）
 */
export type DiscLayout = Pick<
    StageLayout,
    'disc' | 'hub' | 'discStyles' | 'favouritesLogo' | 'favouritesLabel' | 'brandLabel'
>;

/** 每款碟面（以原點為中心、半徑 ART）共用嘅 props */
export interface DiscArtProps {
    layout: DiscLayout;
    /** 封面（Favourites 碟嘅碟面由每款自己揀） */
    cover: Omit<DiscCoverProps, 'favourites'>;
    /** Favourites 碟（♥） */
    favourites: boolean;
}
