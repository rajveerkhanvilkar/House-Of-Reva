"use client";

import React, { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

interface IntroContextValue {
  isIntroActive: boolean;
  hasRevealedHomepage: boolean;
  replayNonce: number;
  completeIntro: () => void;
  replayIntro: () => void;
}

const IntroContext = createContext<IntroContextValue>({
  isIntroActive: false,
  hasRevealedHomepage: true,
  replayNonce: 0,
  completeIntro: () => {},
  replayIntro: () => {},
});

const INTRO_SESSION_KEY = "hor_intro_seen";

const listeners = new Set<() => void>();
let clientOverride: "active" | "completed" | null = null;

function subscribeIntroStore(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function notifyIntroStore() {
  for (const listener of listeners) {
    listener();
  }
}

function getClientIntroSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  if (window.location.pathname !== "/") return false;
  if (clientOverride === "active") return true;
  if (clientOverride === "completed") return false;

  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("intro") === "1") return true;
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) !== "1";
  } catch {
    return false;
  }
}

function getServerIntroSnapshot(): boolean {
  return false;
}

export function IntroProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isHomeRoute = pathname === "/";
  const storeIntroActive = useSyncExternalStore(
    subscribeIntroStore,
    getClientIntroSnapshot,
    getServerIntroSnapshot,
  );

  const isIntroActive = isHomeRoute && storeIntroActive;
  const hasRevealedHomepage = !isIntroActive;
  const [replayNonce, setReplayNonce] = useState<number>(0);

  useEffect(() => {
    if (isIntroActive) {
      document.documentElement.setAttribute("data-intro-active", "true");
    } else {
      document.documentElement.removeAttribute("data-intro-active");
      document.documentElement.style.overflow = "";
      document.documentElement.style.height = "";
      document.documentElement.style.touchAction = "";
      document.body.style.overflow = "";
      document.body.style.height = "";
      document.body.style.touchAction = "";
    }
  }, [isIntroActive, pathname]);

  const completeIntro = useCallback(() => {
    clientOverride = "completed";
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Ignore storage access restriction
    }
    document.documentElement.removeAttribute("data-intro-active");
    notifyIntroStore();
  }, []);

  const replayIntro = useCallback(() => {
    clientOverride = "active";
    try {
      window.sessionStorage.removeItem(INTRO_SESSION_KEY);
    } catch {
      // Ignore
    }
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    document.documentElement.setAttribute("data-intro-active", "true");
    setReplayNonce((n) => n + 1);
    notifyIntroStore();
  }, []);

  return (
    <IntroContext.Provider
      value={{
        isIntroActive,
        hasRevealedHomepage,
        replayNonce,
        completeIntro,
        replayIntro,
      }}
    >
      {children}
    </IntroContext.Provider>
  );
}

export function useIntro() {
  return useContext(IntroContext);
}
