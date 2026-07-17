/** Browser storage and reactive hooks for guest favorites and comparisons. */

"use client";

import { useSyncExternalStore } from "react";

const FAVORITES_KEY = "daou-favorites";
const COMPARE_KEY = "daou-compare";
const EMPTY: string[] = [];
const cache = new Map<string, { raw: string; values: string[] }>();

function read(key: string): string[] {
  if (typeof window === "undefined") return EMPTY;
  const raw = localStorage.getItem(key) || "[]";
  const cached = cache.get(key);
  if (cached?.raw === raw) return cached.values;

  try {
    const parsed: unknown = JSON.parse(raw);
    const values = Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
    cache.set(key, { raw, values });
    return values;
  } catch {
    cache.set(key, { raw, values: EMPTY });
    return EMPTY;
  }
}

function write(key: string, values: string[]) {
  if (typeof window === "undefined") return;
  const raw = JSON.stringify(values);
  localStorage.setItem(key, raw);
  cache.set(key, { raw, values });
  window.dispatchEvent(new Event("daou-storage"));
}

function subscribe(callback: () => void) {
  window.addEventListener("daou-storage", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("daou-storage", callback);
    window.removeEventListener("storage", callback);
  };
}

export const getFavorites = () => read(FAVORITES_KEY);
export const getCompare = () => read(COMPARE_KEY);
export const useFavorites = () => useSyncExternalStore(subscribe, getFavorites, () => EMPTY);
export const useCompare = () => useSyncExternalStore(subscribe, getCompare, () => EMPTY);

export function toggleFavorite(slug: string) {
  const current = read(FAVORITES_KEY);
  const next = current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug];
  write(FAVORITES_KEY, next);
  return next;
}

export function toggleCompare(slug: string) {
  const current = read(COMPARE_KEY);
  const next = current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug].slice(-3);
  write(COMPARE_KEY, next);
  return next;
}

export function clearCompare() {
  write(COMPARE_KEY, []);
}
