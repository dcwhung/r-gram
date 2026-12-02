import { t } from '../../i18n/t';
import { DEFAULT_PLAY_MODE, type PlayMode } from '../../playback/playModes';
import { hitSizeUnits } from '../../stage/geometry';
import type { ButtonId, StageLayout } from '../../stage/layouts';
import { MetalButton } from '../metal-button/MetalButton';

interface SmallButtonsProps {
    layout: StageLayout;
    glow: string;
    /** 有歌（歌書先有內容） */
    hasSong: boolean;
    /** 呢首歌有歌詞（catalog `track.lyrics`；D128：冇就 i 掣變灰） */
    hasLyrics: boolean;
    /** 呢首歌有 MV */
    hasMv: boolean;
    bookletOpen: boolean;
    mvOpen: boolean;
    /** 播緊：播放模式掣著燈 */
    playing: boolean;
    /** 而家嘅播放模式：icon 同名跟佢（冇 = 順序播放） */
    mode?: PlayMode;
    /** 歌單嘅暗層蓋住（S-074）：三粒掣 Tab 唔到、讀屏唔讀 */
    covered?: boolean;
    onBooklet: () => void;
    onMv: () => void;
    onMode: () => void;
}

/**
 * i 掣（D24、D128；設計稿第 21 版 buttonState()）：有歌而且有歌詞先㩒得；歌書開住就一定㩒得（收返，
 * 例如自動轉咗去冇歌詞嘅歌）。冇歌詞時名講埋「此曲沒有歌詞」
 */
const bookletButton = ({ hasSong, hasLyrics, bookletOpen }: SmallButtonsProps) => {
    const label = t('booklet.open');
    const noLyrics = hasSong && !hasLyrics;
    return {
        label: noLyrics ? t('booklet.openNoLyrics', { label }) : label,
        disabled: !bookletOpen && (!hasSong || noLyrics),
    };
};

/**
 * 左邊三粒細掣（設計稿 buttonState()）：
 * - 歌書：有歌、有歌詞先㩒得（D24、D128）；係開關掣，打開咗就著燈兼 `aria-pressed`
 * - MV：有 MV 先㩒得；電視開咗就著燈
 * - 播放模式：光圈 = 播緊（唔係「已按下」，S-034）；模式靠 icon 同名分（設計稿第 20 版 MODES）
 */
export const SmallButtons = (props: SmallButtonsProps) => {
    const { layout, glow } = props;
    const position = (id: ButtonId) => {
        const item = layout.buttons.items.find((button) => button.id === id);
        return { x: item?.x ?? 0, y: item?.y ?? 0 };
    };
    const { covered = false, mode = DEFAULT_PLAY_MODE } = props;
    const common = { glow, covered, metrics: layout.buttons, hitRadius: hitSizeUnits(layout) / 2 };
    const booklet = bookletButton(props);
    return (
        <g data-part="small-buttons" aria-hidden={covered || undefined}>
            <MetalButton
                {...common}
                {...position('booklet')}
                icon="info"
                label={booklet.label}
                disabled={booklet.disabled}
                pressed={props.bookletOpen}
                lit={props.bookletOpen}
                onPress={props.onBooklet}
            />
            <MetalButton
                {...common}
                {...position('mv')}
                icon="mv"
                label={t('mv.open')}
                disabled={!props.hasMv}
                lit={props.mvOpen}
                onPress={props.onMv}
            />
            <MetalButton
                {...common}
                {...position('mode')}
                icon={mode}
                label={t('mode.label', { mode: t(`mode.${mode}`) })}
                lit={props.playing}
                onPress={props.onMode}
            />
        </g>
    );
};
