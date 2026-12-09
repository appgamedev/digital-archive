"use server";
import { z } from "zod";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { MAX_EXCERPT_LINES } from "@/lib/utils";

const TYPES = [
  "missing_song",
  "artist_info",
  "song_correction",
  "lyrics",
  "translation",
  "historical_photo",
  "audio_reference",
  "personal_memory",
] as const;
const RIGHTS = ["owned_by_submitter", "licensed", "public_domain", "short_excerpt", "link_only"] as const;
const NEEDS_RIGHTS = new Set(["lyrics", "translation", "historical_photo", "audio_reference"]);

const schema = z
  .object({
    type: z.enum(TYPES),
    title: z.string().trim().min(2, "Please add a short title.").max(200),
    body: z.string().trim().max(20000).optional().default(""),
    song_id: z.string().uuid().optional().or(z.literal("")),
    artist_id: z.string().uuid().optional().or(z.literal("")),
    rights: z.enum(RIGHTS).optional().or(z.literal("")),
    rights_statement: z.string().trim().max(2000).optional().default(""),
    source_url: z.string().trim().url("Enter a full URL (https://…)").optional().or(z.literal("")),
    contributor_name: z.string().trim().max(120).optional().default(""),
    contributor_email: z.string().trim().email("Enter a valid email").optional().or(z.literal("")),
    credit_publicly: z.boolean(),
    accuracy_consent: z.literal(true, { message: "Please confirm the information is accurate to the best of your knowledge." }),
    // Free-form extra fields (song title in Tigrinya, year, etc.)
    extra_title_ti: z.string().trim().max(200).optional().default(""),
    extra_title_translit: z.string().trim().max(200).optional().default(""),
    extra_artist_name: z.string().trim().max(200).optional().default(""),
    extra_year: z.string().trim().max(20).optional().default(""),
    extra_translation: z.string().trim().max(1000).optional().default(""),
    extra_note: z.string().trim().max(3000).optional().default(""),
  })
  .superRefine((v, ctx) => {
    if (NEEDS_RIGHTS.has(v.type) && !v.rights)
      ctx.addIssue({ code: "custom", path: ["rights"], message: "Tell us what rights you have to share this material." });
    if (NEEDS_RIGHTS.has(v.type) && v.rights && v.rights !== "public_domain" && v.rights !== "link_only" && v.rights !== "short_excerpt" && v.rights_statement.length < 10)
      ctx.addIssue({ code: "custom", path: ["rights_statement"], message: "Briefly describe how you hold or obtained permission." });
    if (v.rights === "link_only" && !v.source_url)
      ctx.addIssue({ code: "custom", path: ["source_url"], message: "Link-only submissions need the URL of the authorized source." });
    if (v.type === "lyrics" && v.rights === "short_excerpt") {
      const n = v.body.split("\n").filter((l) => l.trim()).length;
      if (n === 0 || n > MAX_EXCERPT_LINES)
        ctx.addIssue({ code: "custom", path: ["body"], message: `A short excerpt is 1–${MAX_EXCERPT_LINES} lines. Put your explanation in the box below.` });
      if (!v.source_url)
        ctx.addIssue({ code: "custom", path: ["source_url"], message: "Link to where the full song can be heard or read." });
      if (v.extra_note.length < 20)
        ctx.addIssue({ code: "custom", path: ["extra_note"], message: "Explain what the lines mean — excerpts are shared for commentary." });
    }
    if (v.type === "missing_song" && !v.extra_title_ti && !v.extra_title_translit)
      ctx.addIssue({ code: "custom", path: ["extra_title_ti"], message: "Give the song title in Tigrinya or transliteration." });
  });

export type SubmissionState = {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
  demo?: boolean;
};

const MAX_FILE = 8 * 1024 * 1024;
const ALLOWED_MIME = ["image/jpeg", "image/png", "image/webp", "image/tiff", "audio/mpeg", "audio/mp4", "audio/wav", "application/pdf"];

export async function submitContribution(_prev: SubmissionState, form: FormData): Promise<SubmissionState> {
  // Honeypot: real visitors never fill the hidden "website" field.
  if (String(form.get("website") ?? "")) return { ok: true, message: "Thank you." };

  const raw = Object.fromEntries(
    [...form.entries()].filter(([, v]) => typeof v === "string").map(([k, v]) => [k, v as string]),
  ) as Record<string, string>;
  const parsed = schema.safeParse({
    ...raw,
    credit_publicly: raw.credit_publicly === "on",
    accuracy_consent: raw.accuracy_consent === "on",
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
    return { ok: false, message: "Please check the highlighted fields.", errors };
  }
  const v = parsed.data;

  const file = form.get("attachment");
  const hasFile = file instanceof File && file.size > 0;
  if (hasFile) {
    if (file.size > MAX_FILE) return { ok: false, message: "File too large.", errors: { attachment: "Maximum size is 8 MB." } };
    if (!ALLOWED_MIME.includes(file.type))
      return { ok: false, message: "Unsupported file type.", errors: { attachment: "Use JPG, PNG, WEBP, TIFF, MP3, M4A, WAV or PDF." } };
  }

  if (!isSupabaseConfigured) {
    return {
      ok: true,
      demo: true,
      message:
        "Your submission passed validation. This site is running in demo mode, so it was not stored — connect Supabase to receive contributions.",
    };
  }

  const sb = (await createServerSupabase())!;
  const {
    data: { user },
  } = await sb.auth.getUser();

  let attachment_path: string | null = null;
  if (hasFile) {
    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    attachment_path = `${v.type}/${crypto.randomUUID()}.${ext}`;
    const up = await sb.storage.from("submission-files").upload(attachment_path, file, { contentType: file.type });
    if (up.error) return { ok: false, message: `Upload failed: ${up.error.message}` };
  }

  const { error } = await sb.from("submissions").insert({
    type: v.type,
    title: v.title,
    body: v.body || null,
    song_id: v.song_id || null,
    artist_id: v.artist_id || null,
    rights: v.rights || null,
    rights_statement: v.rights_statement || null,
    contributor_name: v.contributor_name || null,
    contributor_email: v.contributor_email || null,
    credit_publicly: v.credit_publicly,
    attachment_path,
    submitted_by: user?.id ?? null,
    payload: {
      title_ti: v.extra_title_ti || undefined,
      title_translit: v.extra_title_translit || undefined,
      artist_name: v.extra_artist_name || undefined,
      year: v.extra_year || undefined,
      source_url: v.source_url || undefined,
      translation: v.extra_translation || undefined,
      note: v.extra_note || undefined,
    },
  });
  if (error) return { ok: false, message: `Could not save your submission: ${error.message}` };
  return { ok: true, message: "Thank you! Your contribution is now waiting for review by an editor." };
}
