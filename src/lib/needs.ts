import { THRESHOLDS, type Scales } from "./scales";
import { SPHERES, type SphereId, type Wheel } from "./spheres";

export type NeedId = "calm" | "sleep" | "rest" | "move" | "food" | "focus" | "energy";
export const NEEDS: Record<NeedId, { title: string; why: string; tool: string; href: string }> = {
  calm: { title: "Снизить напряжение", why: "Стресс сейчас выше среднего", tool: "Дыхание 4–6", href: "/breathe/" },
  sleep: { title: "Выспаться", why: "Сон проседает сильнее всего", tool: "Эксперимент со сном", href: "/experiment/" },
  rest: { title: "Отдыхать без вины", why: "Отдыха меньше, чем нужно", tool: "Тихий заход на 5 минут", href: "/focus/" },
  move: { title: "Больше движения", why: "Активности мало", tool: "Прогулка 10 минут", href: "/today/" },
  food: { title: "Есть регулярно", why: "Питание сбито", tool: "Минутка: отмечай приёмы пищи", href: "/minutka/" },
  focus: { title: "Собраться с фокусом", why: "Учёба даётся тяжело", tool: "Тихий заход", href: "/focus/" },
  energy: { title: "Вернуть энергию", why: "Кофеин и вода не в балансе", tool: "Минутка: кофеин и вода", href: "/minutka/" },
};
const BY_SPHERE: Record<SphereId, NeedId> = { sleep: "sleep", rest: "rest", state: "calm", activity: "move", food: "food", study: "focus", caffeine: "energy" };
const ORDER: SphereId[] = ["sleep", "rest", "state", "activity", "food", "caffeine", "study"];

/** Main need: high stress first, then the weakest sphere (ties by ORDER). */
export function mainNeed(wheel: Wheel, scales: Scales = {}, priorities: SphereId[] = []): NeedId {
  if (scales.pss4 != null && scales.pss4 >= THRESHOLDS.pss4High) return "calm";
  // What the person asked to improve first beats the lowest score.
  if (priorities[0]) return BY_SPHERE[priorities[0]];
  const min = Math.min(...SPHERES.map((s) => wheel[s.id]));
  const id = ORDER.find((s) => wheel[s] === min) ?? "sleep";
  return BY_SPHERE[id];
}
