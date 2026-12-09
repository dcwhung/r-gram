import { t } from '../../i18n/t';

/*
 * 轉返直向嘅圖示（畫布 96 × 96；線寬喺 rotateNotice.css）：一條箭咀 + 一部由打橫轉返直嘅手機。
 * 手機轉軸偏右（62, 40），箭咀移左，轉動時箭咀唔被手機遮住。純裝飾
 */
const Drawing = () => (
    <svg viewBox="0 0 96 96" aria-hidden="true" focusable="false">
        <path d="M14 52A30 30 0 0 1 26 26" fill="none" stroke="currentColor" />
        <path d="M18 26H26V34" fill="none" stroke="currentColor" />
        <g className="rotate-notice__phone">
            <rect x="48" y="14" width="28" height="52" rx="5" fill="none" stroke="currentColor" />
            <path d="M58 21H66" fill="none" stroke="currentColor" />
        </g>
    </svg>
);

/** 提示（只有呢度係 alert：講點解唔用到，同點樣做）；兩行字 */
export const RotateHint = () => (
    <div className="rotate-notice__hint" role="alert">
        <Drawing />
        <span className="rotate-notice__hint-text">
            <small>{t('rotate.reason')}</small>
            <b>{t('rotate.action')}</b>
        </span>
    </div>
);
