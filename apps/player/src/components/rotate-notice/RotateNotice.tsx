import type { CSSProperties } from 'react';
import { ROTATE_NOTICE_LAYOUT as L } from '../../stage/layouts/rotateNotice';
import { RotateCover } from './RotateCover';
import { RotateHint } from './RotateHint';
import { RotateIdle } from './RotateIdle';
import { RotateInfo } from './RotateInfo';
import { RotateSvg } from './RotateSvg';
import { rotateFit, screenScale } from './rotateFit';
import type { RotateView } from './rotateView';
import { useRotateBox } from './useRotateBox';
import { useRotateChoreo } from './useRotateChoreo';
import './rotateNotice.css';

/** 封面大細、資訊欄邊距、提示離底：版面表係唯一來源，CSS 讀呢幾個變數（W-101） */
const layoutVars = {
    '--rotate-cover': `${L.cover}px`,
    '--rotate-info-left': `${L.info.left}px`,
    '--rotate-info-right': `${L.info.right}px`,
    '--rotate-hint-bottom': `${L.info.hintBottom}px`,
    '--rotate-marquee-gap': `${L.titleMarqueeGap}px`,
    '--rotate-marquee-fade': `${L.titleMarqueeFade}px`,
} as CSSProperties;

/**
 * 橫向提示頁（T-039、T-160；Functional Spec US-015、FR-018、CR-025）。蓋住成個 viewport；舞台同時 `inert` +
 * `aria-hidden`（App），所以讀屏同 Tab 只會去到呢度。左邊係用 app 真零件砌嘅唱片機（碟貼住畫面左下邊），
 * 右邊係載入嘅歌嘅資料（冇歌 = app logo），下面係轉返直向嘅提示；冇任何控制，轉歌時自動跟。
 */
export const RotateNotice = ({ view: target }: { view: RotateView | null }) => {
    const { outer, inner, box } = useRotateBox();
    const { view, pose, slot, textOut } = useRotateChoreo(target);
    const fit = rotateFit(box.safe, L.frame);
    return (
        <div className="rotate-notice" ref={outer} style={layoutVars}>
            <RotateSvg
                width={box.screen.width}
                height={box.screen.height}
                scale={screenScale(box.screen, L.frame)}
                view={view}
                pose={pose}
                slot={slot}
            />
            <div className="rotate-notice__safe" ref={inner} />
            <div
                className="rotate-notice__frame"
                style={{
                    width: L.frame.width,
                    height: L.frame.height,
                    transform: `translate(${fit.x}px, ${fit.y}px) scale(${fit.scale})`,
                }}
            >
                <div className="rotate-notice__right" data-out={textOut || undefined}>
                    {view ? (
                        <>
                            <RotateCover view={view.cover} />
                            <RotateInfo view={view} />
                        </>
                    ) : target ? null : (
                        <RotateIdle />
                    )}
                </div>
                <RotateHint />
            </div>
        </div>
    );
};
