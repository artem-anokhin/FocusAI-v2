"use client";
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { TabBar, type TabKey } from "./TabBar";
import { LoadError, Skeleton } from "./EmptyState";

type Props = { children: ReactNode; tab?: TabKey | null; gap?: number; className?: string; style?: CSSProperties; label?: string; loading?: boolean; skel?: "today"; wide?: boolean };

export function Screen({ children, tab = null, gap, className = "", style, label, loading, skel, wide }: Props) {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    if (!loading) return; // stuck resets on unmount/remount of the loading branch
    const t = setTimeout(() => setStuck(true), 10000);
    return () => clearTimeout(t);
  }, [loading]);
  return (
    <>
      <main className={`screen ${tab ? "" : "no-tabs"} ${wide ? "md:max-w-[720px] lg:max-w-[960px]" : ""} ${className}`} style={{ ...(gap ? { gap } : {}), ...style }} aria-label={label}>
        {loading ? stuck ? <LoadError onRetry={() => location.reload()} /> : <Skeleton shape={skel} /> : children}
      </main>
      {tab && <TabBar active={tab} />}
    </>
  );
}

export function Spacer() {
  return <div className="flex-1" aria-hidden="true" />;
}
