"use client";
import { useCallback, useEffect, type ReactNode } from "react";
import { ThemeProvider, type Mode, type ThemeId } from "@/lib/theme";
import { getMeta, hasConsent, saveSettings, useLive } from "@/lib/db";
import { OnboardingProvider } from "@/lib/onboarding";
import { DemoBanner } from "@/components/DemoBanner";

export function Providers({ children }: { children: ReactNode }) {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  const settings = useLive(() => getMeta("settings"));
  const persist = useCallback((t: { theme: ThemeId; mode: Mode }) => {
    void hasConsent().then(async (ok) => {
      if (ok) await saveSettings(t);
    });
  }, []);
  const initial = settings ? { theme: settings.theme, mode: settings.mode } : null;
  return (
    <ThemeProvider initial={initial} onChange={persist}>
      <OnboardingProvider>
        <DemoBanner />
        {children}
      </OnboardingProvider>
    </ThemeProvider>
  );
}
