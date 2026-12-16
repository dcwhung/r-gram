import { createContext, useContext } from 'react';

/**
 * 而家係唔係電腦機身（CR-033 D243；Stage 嘅 `desk`）。元件唔自己讀 media query：
 * PaneBackdrop（電腦唔畫每屏底色）同 SplitStageSvg（成部機一塊漸層、幼紋開關）讀呢度
 */
export const DeskContext = createContext(false);

export const useDesk = (): boolean => useContext(DeskContext);
