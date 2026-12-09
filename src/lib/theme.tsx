"use client";
import { createContext, useCallback, useRef, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type ThemeId = "d" | "a" | "b" | "c";
export type Mode = "light" | "dark" | "system";
export const THEMES: { id: ThemeId; name: string }[] = [
  { id: "a", name: "Мягкая" },
  { id: "d", name: "Голубой" },
  { id: "b", name: "Мультяшная" },
  { id: "c", name: "Сад и небо" },
];
export const THEME_CACHE_KEY = "focusai-theme";

type Ctx = { theme: ThemeId; mode: Mode; dark: boolean; set: (p: { theme?: ThemeId; mode?: Mode }) => void };
const ThemeCtx = createContext<Ctx>({ theme: "a", mode: "system", dark: false, set: () => {} });

const isTheme = (v: unknown): v is ThemeId => v === "d" || v === "a" || v === "b" || v === "c";
const isMode = (v: unknown): v is Mode => v === "light" || v === "dark" || v === "system";

type Props = { children: ReactNode; initial?: { theme: ThemeId; mode: Mode } | null; onChange?: (t: { theme: ThemeId; mode: Mode }) => void };

export function ThemeProvider({ children, initial, onChange }: Props) {
  const [state, setState] = useState<{ theme: ThemeId; mode: Mode }>({ theme: "a", mode: "system" });
  const [override, setOverride] = useState<{ theme?: ThemeId; mode?: Mode }>({});
  const [systemDark, setSystemDark] = useState(false);

  // Once the person picks a theme here, a late echo of an older saved value must not undo it.
  const touched = useRef(false);
  useEffect(() => {
    if (!touched.current && initial?.theme && initial.mode) setState({ theme: initial.theme, mode: initial.mode });
  }, [initial?.theme, initial?.mode]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("theme");
    const m = q.get("mode");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read URL once on mount
    setOverride({ theme: isTheme(t) ? t : undefined, mode: isMode(m) ? m : undefined });
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const h = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, []);

  const theme = override.theme ?? state.theme;
  const mode = override.mode ?? state.mode;
  const dark = mode === "dark" || (mode === "system" && systemDark);

  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = theme;
    el.dataset.mode = dark ? "dark" : "light";
  }, [theme, dark]);

  const set = useCallback(
    (p: { theme?: ThemeId; mode?: Mode }) => {
      touched.current = true;
      setOverride({});
      const next = { ...state, ...p };
      setState(next);
      onChange?.(next);
    },
    [onChange, state],
  );

  const value = useMemo(() => ({ theme, mode, dark, set }), [theme, mode, dark, set]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);

/** Runs before paint: applies the cached theme (written only after consent) to avoid a flash. */
export const themeBootScript = `try{var c=JSON.parse(localStorage.getItem("${THEME_CACHE_KEY}")||"null");var q=new URLSearchParams(location.search);var t=q.get("theme")||(c&&c.theme)||"a";var m=q.get("mode")||(c&&c.mode)||"system";var d=m==="dark"||(m==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=t;document.documentElement.dataset.mode=d?"dark":"light"}catch(e){}`;
