import { t } from '../../i18n/t';

const ICON_URL = `${import.meta.env.BASE_URL}icons/icon-192.png`;

/** 冇歌載入：app 圖示同名（名用 app 字體 --font-slab，同開 app 載入畫面一樣） */
export const RotateIdle = () => (
    <div className="rotate-notice__idle">
        <img src={ICON_URL} alt="" draggable={false} />
        <p>{t('app.name')}</p>
    </div>
);
