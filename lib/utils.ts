import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(input: string) {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ሀ-፿]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export const GENDER_LABEL: Record<string, string> = {
  male: "Male singer",
  female: "Female singer",
  group: "Group",
  unknown: "Unknown",
};

export const RIGHTS_LABEL: Record<string, string> = {
  owned_by_submitter: "Published by the rights holder",
  licensed: "Published with permission",
  public_domain: "Public domain",
  short_excerpt: "Short excerpt for commentary",
  link_only: "Available from an authorized source",
};

/** Rights under which a full lyric card may be generated and downloaded. */
export const CARD_ALLOWED_RIGHTS = new Set(["owned_by_submitter", "licensed", "public_domain"]);

/**
 * Short excerpts are quoted for commentary and translation only. Keep them to
 * a tiny portion of a song; the same limit is enforced by a database
 * constraint (supabase/migrations/…0004_short_excerpts.sql).
 */
export const MAX_EXCERPT_LINES = 2;
