import logoUrl from '../../assets/logo-full.png';
import type { BrandLabelLayout, FavouritesLogoLayout } from '../../stage/layouts';
import { px, ratio } from '../svgNumber';
import { BrandLabel } from './BrandLabel';
import { markCoverFailed, useCoverFailed } from './coverFailures';
import { DISC_ART_RADIUS as ART } from './discArt';
import type { BrandFace } from './discFace';

export interface DiscCoverProps {
    /** 大封面；null = 冇 */
    coverUrl: string | null;
    /** 縮圖（轉盤兩旁嘅碟用；正中嘅碟墊喺大封面下面，大封面未載入完都唔會空白）；null = 冇 */
    thumbUrl?: string | null;
    accent: string;
    /** 碟轉緊（播緊） */
    spinning: boolean;
    /**
     * Favourites 碟（T-070）：碟面底色同 logo，唔用封面；null／冇畀 = 封面。
     * CD 開關 = 黑色碟 + logo；黑膠 = 紅色圓標 + logo（T-119）
     */
    favourites?: FavouritesFaceStyle | null;
    /** 冇封面／封面載入失敗嘅碟面（T-158；`brandFaceFor()`）；null／冇畀 = 封面 */
    brand?: BrandCover | null;
}

/** 冇封面／失敗嘅碟面連圓標嘅版面 */
export interface BrandCover extends BrandFace {
    layout: BrandLabelLayout;
}

export interface FavouritesFaceStyle {
    logo: FavouritesLogoLayout;
    fill: string;
}

/**
 * 一張封面圖。載入失敗（冇 CORS、404、離線未 cache）就唔畫，唔出瀏覽器自己嘅「圖片失敗」圖案（backlog B-076）；
 * 失敗記喺共用記錄（D202）：用同一張圖嘅地方一齊知，碟面一齊換。網址變咗就重新試。
 */
const CoverImage = ({ href }: { href: string }) => {
    const failed = useCoverFailed(href);
    if (failed) return null;
    return (
        <image
            href={href}
            crossOrigin="anonymous"
            x={-ART}
            y={-ART}
            width={ART * 2}
            height={ART * 2}
            preserveAspectRatio="xMidYMid slice"
            onError={() => markCoverFailed(href)}
        />
    );
};

/**
 * Favourites 碟面：全個 RubberBand logo 喺碟芯正下方。CD 開關係黑膠底（設計稿 COVERS.favourites），
 * 黑膠圓標係紅色底（設計稿第 21 版補一 labelArt()）
 */
const FavouritesFace = ({ logo, fill }: FavouritesFaceStyle) => {
    const width = ART * logo.width;
    const height = width * logo.aspect;
    return (
        <g data-part="favourites-face">
            <circle r={ART} fill={fill} />
            <image
                href={logoUrl}
                x={px(-width / 2)}
                y={px(ART * logo.centreY - height / 2)}
                width={px(width)}
                height={px(height)}
            />
        </g>
    );
};

/**
 * 冇封面／失敗：圓標款 = 呢層就係圓標；圖案款 = 成隻碟底色 + 中間圓標（設計稿 coverlessFace()、failedFace()）
 */
const BrandCoverFace = ({ disc, labelScale, label, layout }: BrandCover) => (
    <g data-part="brand-face">
        {disc ? <circle data-part="brand-disc" r={ART} fill={disc} /> : null}
        <g transform={labelScale === 1 ? undefined : `scale(${ratio(labelScale)})`}>
            <BrandLabel r={ART} face={label} layout={layout} />
        </g>
    </g>
);

/** 封面：專輯色墊底（載入中見到佢）→ 縮圖 → 大封面 */
const CoverFace = ({
    coverUrl,
    thumbUrl,
    accent,
}: Pick<DiscCoverProps, 'coverUrl' | 'thumbUrl' | 'accent'>) => (
    <>
        <circle data-part="cover-fill" r={ART} fill={accent} />
        {thumbUrl && <CoverImage key="thumb" href={thumbUrl} />}
        {coverUrl && <CoverImage key="cover" href={coverUrl} />}
    </>
);

/** 封面層揀邊款：Favourites 碟面 → 冇封面／失敗碟面 → 封面 */
const Face = ({ favourites = null, brand = null, ...cover }: Omit<DiscCoverProps, 'spinning'>) => {
    if (favourites) return <FavouritesFace {...favourites} />;
    if (brand) return <BrandCoverFace {...brand} />;
    return <CoverFace {...cover} />;
};

/**
 * 封面層（跟碟轉；轉動嘅動畫長駐喺呢層，disc.css）：Favourites 碟用自己嘅碟面；冇封面或者載入失敗用圓標 + logo
 *（T-158）；否則專輯色墊底、上面縮圖同大封面
 */
export const DiscCover = ({ spinning, ...face }: DiscCoverProps) => (
    <g data-part="cover" className="disc-cover" data-spinning={spinning}>
        <Face {...face} />
    </g>
);
