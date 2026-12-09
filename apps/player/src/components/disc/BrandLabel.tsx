import inkLogoUrl from '../../assets/logo-ink.png';
import logoUrl from '../../assets/logo-full.png';
import type { BrandLabelLayout } from '../../stage/layouts';
import { px } from '../svgNumber';
import type { BrandLabelFace } from './discFace';
import { LABEL_INK } from './labelInk';
import { useLabelMeasure } from './labelMeasure';
import { cachedLabelWordLines } from './labelWord';

interface BrandLabelProps {
    /** 圓標半徑（碟面單位） */
    r: number;
    face: BrandLabelFace;
    layout: BrandLabelLayout;
}

/**
 * 黑色 logo：預先由 logo-full.png 轉出嘅實心純黑圖（`assets/logo-ink.png`：RGB 全 0、alpha × 1.6，
 * 同設計稿 fInkLogo 嘅 feColorMatrix 一樣），唔喺碟疊逐格用濾鏡（R-42、T-131）。白色 logo 照原圖
 */
const LOGO_FOR = { [LABEL_INK.BLACK]: inkLogoUrl, [LABEL_INK.WHITE]: logoUrl } as const;

/** 一至兩行字，兩行時整體以 `word.y` 做中心（設計稿 labelWord()） */
const LabelWord = ({ r, face, layout }: BrandLabelProps) => {
    const { lines, size } = cachedLabelWordLines(face.word, layout, useLabelMeasure());
    const height = r * size;
    const gap = height * layout.wrap.lineGap;
    const top = r * layout.word.y - ((lines.length - 1) * gap) / 2;
    const ink = face.ink === LABEL_INK.BLACK ? layout.inkBlack : layout.inkWhite;
    return (
        <g data-part="brand-word" className="brand-word" fill={ink}>
            {lines.map((line, index) => (
                <text
                    // 兩行字可以一樣（例如重複嘅字詞），用位置做 key（S-688）
                    key={index}
                    y={px(top + index * gap)}
                    textAnchor="middle"
                    fontSize={px(height)}
                    letterSpacing={px((height * layout.word.spacing) / layout.word.size)}
                >
                    {line}
                </text>
            ))}
        </g>
    );
};

/**
 * 冇封面／封面載入失敗嘅圓標（Functional Spec D196–D200；設計稿第 26 版 brandLabel()）：底色 + logo（壓碟上面）
 * + 字（壓碟下面，Lubalin）；logo 同字只會係純黑或者純白。裝飾，讀屏唔讀（D202）
 */
export const BrandLabel = ({ r, face, layout }: BrandLabelProps) => {
    const width = r * layout.logo.width;
    const height = width * layout.logo.aspect;
    return (
        <g data-part="brand-label" data-ink={face.ink} aria-hidden="true">
            <circle r={px(r)} fill={face.fill} />
            <image
                href={LOGO_FOR[face.ink]}
                x={px(-width / 2)}
                y={px(r * layout.logo.centreY - height / 2)}
                width={px(width)}
                height={px(height)}
            />
            <LabelWord r={r} face={face} layout={layout} />
        </g>
    );
};
