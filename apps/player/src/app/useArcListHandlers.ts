import type { HomeHandlers } from './Turntable';
import { useListClosing } from './useListClosing';

type ArcHandlers = Pick<HomeHandlers, 'onCloseList' | 'onFocusListTrack' | 'onPlayListTrack'>;

interface ArcListWiring {
    /** 收返歌單（已經包好 focus 交返碟面；useListOpener.closeList） */
    closeList: () => void;
    /** 揀咗歌播之後 focus 交畀唱片夾（useSpindleFocus） */
    focusSpindleAfter: (action: () => void) => () => void;
}

/**
 * 弧線歌單嘅 handler（T-037、S-074；T-163 CR-028 D216）：收返先行收起動畫（useListClosing），完咗先收、交 focus；
 * 收緊期間唔播（Enter、㩒唱片夾 = 設計稿第 28 版 playpause 嘅 listClosing 檢查）
 */
export const useArcListHandlers = (
    listOpen: boolean,
    handlers: Pick<HomeHandlers, 'onFocusListTrack' | 'onPlayListTrack' | 'onSpindle'>,
    { closeList, focusSpindleAfter }: ArcListWiring,
) => {
    const { closing, close } = useListClosing(listOpen, closeList);
    const unlessClosing =
        <A extends unknown[]>(action: (...args: A) => void) =>
        (...args: A): void => {
            if (!closing) action(...args);
        };
    const list: ArcHandlers = {
        onCloseList: close,
        onFocusListTrack: handlers.onFocusListTrack,
        onPlayListTrack: unlessClosing((trackId: string) =>
            focusSpindleAfter(() => handlers.onPlayListTrack(trackId))(),
        ),
    };
    return { closing, list, onSpindle: unlessClosing(handlers.onSpindle) };
};
