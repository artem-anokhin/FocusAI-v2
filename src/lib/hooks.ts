"use client";
import { db, getMeta, useLive } from "./db";
import { findDiscoveries } from "./discoveries";
import { isUnlocked, markedDays, type Feature } from "./unlocks";
import { DEFAULT_SETTINGS } from "./types";

export function useAppData() {
  const data = useLive(async () => {
    const [consent, profile, settings, startMap, checkins] = await Promise.all([getMeta("consent"), getMeta("profile"), getMeta("settings"), getMeta("startMap"), db.checkins.orderBy("date").toArray()]);
    return { consent, profile, settings: settings ?? DEFAULT_SETTINGS, startMap, checkins };
  });
  const checkins = data?.checkins ?? [];
  const days = markedDays(checkins);
  const settings = data?.settings ?? DEFAULT_SETTINGS;
  return {
    ready: !!data,
    consent: !!data?.consent,
    profile: data?.profile,
    startMap: data?.startMap,
    settings,
    checkins,
    days,
    unlocked: (f: Feature) => isUnlocked(f, days, settings.showAll),
    discoveries: () => findDiscoveries(checkins),
  };
}

export function useActiveExperiment() {
  return useLive(() => db.experiments.where("status").equals("active").first());
}
