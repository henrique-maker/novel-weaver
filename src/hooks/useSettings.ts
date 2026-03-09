import { useState, useCallback, useEffect } from "react";

export type TypingSpeed = "slow" | "normal" | "fast";
export type DisplayMode = "streaming" | "buffered"; // buffered = show all at once

interface Settings {
  typingSpeed: TypingSpeed;
  maxTokens: number; // 500-12000
  displayMode: DisplayMode;
  autoApprovePlan: boolean; // Skip plan preview
  tokensPerBlock: number; // 2000-5000
  lyricism: number; // 0-100
  pacing: number; // 0-100
}

const STORAGE_KEY = "light-novel-settings";

const SPEED_INTERVALS: Record<TypingSpeed, number> = {
  slow: 120,    // 120ms between updates
  normal: 60,   // 60ms between updates
  fast: 30,     // 30ms between updates
};

const DEFAULT_SETTINGS: Settings = {
  typingSpeed: "normal",
  maxTokens: 4000,
  displayMode: "buffered", // Default to buffered to avoid mobile jitter
  autoApprovePlan: false, // Default to showing plan preview
  tokensPerBlock: 3000, // Default block size
  lyricism: 55,
  pacing: 50,
};

export function useSettings() {
  const [settings, setSettingsState] = useState<Settings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  // Persist to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  }, [settings]);

  const setTypingSpeed = useCallback((speed: TypingSpeed) => {
    setSettingsState((prev) => ({ ...prev, typingSpeed: speed }));
  }, []);

  const setMaxTokens = useCallback((tokens: number) => {
    setSettingsState((prev) => ({ ...prev, maxTokens: Math.min(12000, Math.max(500, tokens)) }));
  }, []);

  const setDisplayMode = useCallback((mode: DisplayMode) => {
    setSettingsState((prev) => ({ ...prev, displayMode: mode }));
  }, []);

  const setAutoApprovePlan = useCallback((auto: boolean) => {
    setSettingsState((prev) => ({ ...prev, autoApprovePlan: auto }));
  }, []);

  const setTokensPerBlock = useCallback((tokens: number) => {
    setSettingsState((prev) => ({ ...prev, tokensPerBlock: Math.min(5000, Math.max(2000, tokens)) }));
  }, []);

  const setLyricism = useCallback((value: number) => {
    setSettingsState((prev) => ({ ...prev, lyricism: Math.min(100, Math.max(0, value)) }));
  }, []);

  const setPacing = useCallback((value: number) => {
    setSettingsState((prev) => ({ ...prev, pacing: Math.min(100, Math.max(0, value)) }));
  }, []);

  const getUpdateInterval = useCallback(() => {
    return SPEED_INTERVALS[settings.typingSpeed];
  }, [settings.typingSpeed]);

  return {
    settings,
    setTypingSpeed,
    setMaxTokens,
    setDisplayMode,
    setAutoApprovePlan,
    setTokensPerBlock,
    setLyricism,
    setPacing,
    getUpdateInterval,
  };
}
