import { Armchair, BookOpen, CalendarClock, Coffee, Footprints, GraduationCap, Hourglass, Moon, Smile, Target, Users, Utensils, Wind, Zap, type LucideIcon } from "lucide-react";

/** One icon set for spheres and topics: lucide, same stroke, in a tinted square. */
const ICONS: Record<string, { icon: LucideIcon; tint: number }> = {
  sleep: { icon: Moon, tint: 1 },
  food: { icon: Utensils, tint: 3 },
  caffeine: { icon: Coffee, tint: 5 },
  state: { icon: Smile, tint: 4 },
  activity: { icon: Footprints, tint: 2 },
  study: { icon: BookOpen, tint: 3 },
  rest: { icon: Armchair, tint: 1 },
  focus: { icon: Target, tint: 5 },
  stress: { icon: Wind, tint: 4 },
  routine: { icon: CalendarClock, tint: 2 },
  procrastination: { icon: Hourglass, tint: 3 },
  energy: { icon: Zap, tint: 5 },
  move: { icon: Footprints, tint: 2 },
  exams: { icon: GraduationCap, tint: 1 },
  social: { icon: Users, tint: 4 },
};

export function SphereIcon({ id, size = 30, on = false }: { id: string; size?: number; on?: boolean }) {
  const it = ICONS[id] ?? ICONS.focus!;
  const Icon = it.icon;
  return (
    <span className="flex flex-none items-center justify-center" style={{ width: size, height: size, borderRadius: size * 0.32, background: on ? "rgba(255,255,255,.25)" : `var(--t${it.tint})`, color: on ? "currentColor" : "var(--ink-head)" }} aria-hidden>
      <Icon size={Math.round(size * 0.55)} strokeWidth={2} />
    </span>
  );
}
