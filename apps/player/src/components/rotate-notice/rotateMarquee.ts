import { MOTION } from '../../config/motion';
import { MS_PER_SECOND } from '../../config/units';
import { ROTATE_NOTICE_LAYOUT as L } from '../../stage/layouts/rotateNotice';

/**
 * 歌名跑馬燈（用戶 2026-12-09）：兩份歌名中間隔 titleMarqueeGap，每圈行一份歌名加空位，接駁位睇唔出；
 * 速度固定，所以歌名越長一圈越耐
 */
export const marqueeTiming = (textWidth: number) => {
    const distance = textWidth + L.titleMarqueeGap;
    return { shift: -distance, ms: (distance / MOTION.loop.rotateMarqueePxPerSec) * MS_PER_SECOND };
};
