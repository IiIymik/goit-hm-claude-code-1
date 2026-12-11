"use client";

import { useCallback, useRef, useSyncExternalStore } from "react";

import {
  applyTheme,
  DEFAULT_THEME,
  isTheme,
  THEME_STORAGE_KEY,
  type Theme,
} from "@/lib/theme";

function getSnapshot(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

function getServerSnapshot(): Theme {
  return DEFAULT_THEME;
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  // Keep other open tabs in sync with the saved choice.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== THEME_STORAGE_KEY) return;
    applyTheme(isTheme(event.newValue) ? event.newValue : DEFAULT_THEME);
  };
  window.addEventListener("storage", onStorage);

  return () => {
    observer.disconnect();
    window.removeEventListener("storage", onStorage);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  // The theme most recently asked for. A view transition applies the class a
  // moment later, so quick clicks must count from this, not from the DOM.
  const targetRef = useRef<Theme | null>(null);
  // The colour animation that is still running, if any.
  const transitionRef = useRef<ViewTransition | null>(null);

  const setTheme = useCallback((next: Theme) => {
    targetRef.current = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage unavailable (private mode, blocked): still switch for this visit.
    }

    // A click during the animation: finish it and switch instantly instead of
    // restarting the fade on every click, which makes the page flicker.
    if (transitionRef.current) {
      applyTheme(next);
      transitionRef.current.skipTransition();
      return;
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion || typeof document.startViewTransition !== "function") {
      applyTheme(next);
      return;
    }

    // Apply the latest target, so a skipped transition can't bring back the
    // theme it was started with.
    const transition = document.startViewTransition(() =>
      applyTheme(targetRef.current ?? next),
    );
    transitionRef.current = transition;
    // Skipping rejects `ready` with an AbortError; that is expected.
    transition.ready.catch(() => {});
    const done = () => {
      if (transitionRef.current === transition) transitionRef.current = null;
    };
    transition.finished.then(done, done);
  }, []);

  const toggleTheme = useCallback(() => {
    const current =
      transitionRef.current && targetRef.current
        ? targetRef.current
        : getSnapshot();
    setTheme(current === "dark" ? "light" : "dark");
  }, [setTheme]);

  return { theme, setTheme, toggleTheme };
}
