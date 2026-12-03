import type { CSSProperties, ReactNode } from "react";
import { TabBar, type TabKey } from "./TabBar";

type Props = { children: ReactNode; tab?: TabKey | null; gap?: number; className?: string; style?: CSSProperties; label?: string };

export function Screen({ children, tab = null, gap, className = "", style, label }: Props) {
  return (
    <>
      <main className={`screen ${tab ? "" : "no-tabs"} ${className}`} style={{ ...(gap ? { gap } : {}), ...style }} aria-label={label}>
        {children}
      </main>
      {tab && <TabBar active={tab} />}
    </>
  );
}

export function Spacer() {
  return <div className="flex-1" aria-hidden="true" />;
}
