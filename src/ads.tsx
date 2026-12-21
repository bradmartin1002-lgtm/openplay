import { createContext, useContext } from 'react';
import type { AdsConfig } from './types';

export const EMPTY_ADS: AdsConfig = {
  client: '',
  slots: { leaderboard: '', rectangle: '', feed: '', window: '' },
};

export interface AdsContextValue {
  ads: AdsConfig;
  /** True after the AdSense script has loaded. */
  ready: boolean;
  /** True when the AdSense script failed to load (for example, a blocker). */
  failed: boolean;
}

export const AdsContext = createContext<AdsContextValue>({
  ads: EMPTY_ADS,
  ready: false,
  failed: false,
});

export function useAds(): AdsContextValue {
  return useContext(AdsContext);
}
