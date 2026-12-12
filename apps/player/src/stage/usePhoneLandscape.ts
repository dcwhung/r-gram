import { useSyncExternalStore } from 'react';
import { needsPortrait } from './deviceClass';
import { currentViewport, subscribeViewport } from './useStageMode';

const snapshot = () => needsPortrait(currentViewport());

/** 要唔要出「請打直」：手機打橫，或者電腦、平板打橫但唔夠闊（CR-029；跟住轉機、視窗大細同主要輸入） */
export const usePhoneLandscape = (): boolean => useSyncExternalStore(subscribeViewport, snapshot);
