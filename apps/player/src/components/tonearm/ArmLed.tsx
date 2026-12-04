import { ARM_SKIN } from '../../stage/layouts/skin/tonearm';
import { ratio } from '../svgNumber';
import { useBlurFilter } from '../textures/realFilters';
import { HEAD_AT } from './armFrame';

interface ArmLedProps {
    /** 唱針放低、播緊（開場等放低之後先著） */
    lit: boolean;
    /** 專輯色 */
    glow: string;
}

/**
 * 唱頭小燈（D168；設計稿 ledReal）：唱頭座標兩條長槽中間。播緊著專輯色加光暈，停咗係凹入嘅深灰；
 * 右上一點反光
 */
export const ArmLed = ({ lit, glow }: ArmLedProps) => {
    const { x, y, r, halo, haloOpacity, haloBlur, off, well, glint } = ARM_SKIN.led;
    const blur = useBlurFilter(haloBlur);
    return (
        <g transform={HEAD_AT}>
            <g data-swap="led">
                {lit && (
                    <circle
                        data-part="led-glow"
                        className="tonearm-led-glow"
                        cx={x}
                        cy={y}
                        r={halo}
                        fill={glow}
                        opacity={haloOpacity}
                        filter={blur}
                    />
                )}
                <circle
                    cx={x}
                    cy={y}
                    r={ratio(r + well.grow)}
                    fill={well.color}
                    opacity={well.opacity}
                />
                <circle data-part="led" cx={x} cy={y} r={r} fill={lit ? glow : off} />
                <circle
                    cx={ratio(x + r * glint.dx)}
                    cy={ratio(y + r * glint.dy)}
                    r={ratio(r * glint.r)}
                    fill={glint.color}
                    opacity={glint.opacity}
                />
            </g>
        </g>
    );
};
