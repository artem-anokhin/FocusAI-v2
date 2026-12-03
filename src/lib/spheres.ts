export const SPHERES = [
  { id: "sleep", label: "Сон", tint: "#E9E2FF" },
  { id: "food", label: "Питание", tint: "#FFE3D3" },
  { id: "caffeine", label: "Кофеин и вода", tint: "#E1EEFF" },
  { id: "state", label: "Состояние", tint: "#FFE3EC" },
  { id: "activity", label: "Активность", tint: "#DDF5E5" },
  { id: "study", label: "Учёба", tint: "#F3EEDF" },
  { id: "rest", label: "Отдых", tint: "#ECE6FF" },
] as const;
export type SphereId = (typeof SPHERES)[number]["id"];
export type Wheel = Record<SphereId, number>;
export const sphereLabel = (id: SphereId) => SPHERES.find((s) => s.id === id)!.label;
export const emptyWheel = (): Wheel => ({ sleep: 5, food: 5, caffeine: 5, state: 5, activity: 5, study: 5, rest: 5 });
/** Lowest spheres (≤ limit), weakest first. */
export function weakSpheres(w: Wheel, limit = 4): SphereId[] {
  return SPHERES.map((s) => s.id)
    .filter((id) => w[id] <= limit)
    .sort((a, b) => w[a] - w[b]);
}
