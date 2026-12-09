"use server";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireEditor, requireSuperAdmin } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ENTITIES } from "@/lib/admin/entities";
import { MAX_EXCERPT_LINES, slugify } from "@/lib/utils";

const DEMO_ERROR = "Demo mode: connect Supabase to save changes.";
const MAX_IMAGE = 6 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

export type ActionState = { ok?: boolean; error?: string; message?: string };

function str(form: FormData, k: string) {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
}

/* ─── Generic entity save / delete ─────────────────────────────────────── */

export async function saveEntity(entityKey: string, id: string | null, _prev: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { error: DEMO_ERROR };
  const cfg = ENTITIES[entityKey];
  if (!cfg) return { error: "Unknown entity" };
  const { sb, session } = await requireEditor();

  const row: Record<string, unknown> = {};
  const m2m: Array<{ join: NonNullable<(typeof cfg.fields)[number]["join"]>; ids: string[] }> = [];

  for (const f of cfg.fields) {
    const raw = str(form, f.name);
    switch (f.type) {
      case "checkbox":
        row[f.name] = form.get(f.name) === "on";
        break;
      case "number": {
        if (raw === "") row[f.name] = null;
        else {
          const n = Number(raw);
          if (!Number.isFinite(n)) return { error: `${f.label} must be a number.` };
          row[f.name] = Math.trunc(n);
        }
        break;
      }
      case "tags":
        row[f.name] = raw.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean);
        break;
      case "uuidlist":
        row[f.name] = form.getAll(f.name).map(String).filter(Boolean);
        break;
      case "datetime":
        row[f.name] = raw ? new Date(raw).toISOString() : null;
        break;
      case "m2m":
        m2m.push({ join: f.join!, ids: form.getAll(f.name).map(String).filter(Boolean) });
        break;
      case "slug":
        row[f.name] = slugify(raw || str(form, f.from ?? "") || crypto.randomUUID().slice(0, 8));
        break;
      case "image": {
        const file = form.get(`${f.name}__file`);
        if (file instanceof File && file.size > 0) {
          if (file.size > MAX_IMAGE) return { error: `${f.label}: maximum 6 MB.` };
          if (!IMAGE_TYPES.includes(file.type)) return { error: `${f.label}: use JPG, PNG, WEBP or AVIF.` };
          const ext = file.type.split("/")[1];
          const path = `${entityKey}/${crypto.randomUUID()}.${ext}`;
          const up = await sb.storage.from(f.bucket!).upload(path, file, { contentType: file.type, upsert: false });
          if (up.error) return { error: `Upload failed: ${up.error.message}` };
          row[f.name] = sb.storage.from(f.bucket!).getPublicUrl(path).data.publicUrl;
        } else row[f.name] = raw || null;
        break;
      }
      default:
        row[f.name] = raw === "" ? null : raw;
    }
    if (f.required && (row[f.name] === null || row[f.name] === "") && f.type !== "m2m")
      return { error: `${f.label} is required.` };
  }

  if (!id && ["artists", "songs", "sources", "editorial_articles", "reels"].includes(cfg.table)) row.created_by = session.userId;
  if (cfg.table === "playlists" && !id) row.owner_id = session.userId;

  const res = id
    ? await sb.from(cfg.table).update(row).eq("id", id).select("id").single()
    : await sb.from(cfg.table).insert(row).select("id").single();
  if (res.error) return { error: res.error.message.includes("duplicate key") ? "That slug is already used — choose another." : res.error.message };
  const savedId = res.data.id as string;

  for (const { join, ids } of m2m) {
    const del = await sb.from(join.table).delete().eq(join.ownKey, savedId);
    if (del.error) return { error: del.error.message };
    if (ids.length) {
      const ins = await sb
        .from(join.table)
        .insert(ids.map((other, i) => ({ [join.ownKey]: savedId, [join.otherKey]: other, ...(join.ordered ? { position: i } : {}) })));
      if (ins.error) return { error: ins.error.message };
    }
  }

  revalidateTag("archive");
  revalidatePath("/", "layout");
  if (!id) redirect(`/admin/${entityKey}/${savedId}?saved=1`);
  return { ok: true, message: "Saved." };
}

export async function deleteEntity(entityKey: string, id: string) {
  if (!isSupabaseConfigured) return;
  const cfg = ENTITIES[entityKey];
  if (!cfg) return;
  const { sb, session } = await requireEditor();
  if (cfg.superAdminOnlyDelete && session.profile?.role !== "super_admin") redirect(`/admin/${entityKey}/${id}?error=forbidden`);
  const { error } = await sb.from(cfg.table).delete().eq("id", id);
  if (error) redirect(`/admin/${entityKey}/${id}?error=${encodeURIComponent(error.message)}`);
  revalidateTag("archive");
  revalidatePath("/", "layout");
  redirect(`/admin/${entityKey}?deleted=1`);
}

/* ─── Lyrics, translations, annotations ────────────────────────────────── */

const lines = (s: string) => s.replace(/\r/g, "").split("\n").map((l) => l.trimEnd());
const trimTrailingEmpty = (arr: string[]) => {
  while (arr.length && !arr[arr.length - 1]) arr.pop();
  return arr;
};

export async function saveLyric(songId: string, _p: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { error: DEMO_ERROR };
  const { sb, session } = await requireEditor();
  const rights = str(form, "rights");
  const external_url = str(form, "external_url") || null;
  if (!rights) return { error: "Choose the rights basis." };
  if (rights === "link_only" && !external_url) return { error: "Link-only lyrics need an authorized source URL." };
  if (rights === "short_excerpt") {
    if (trimTrailingEmpty(lines(str(form, "lines"))).length > MAX_EXCERPT_LINES)
      return { error: `A short excerpt can be at most ${MAX_EXCERPT_LINES} lines.` };
    if (!external_url) return { error: "Excerpts need a source link where the full song can be heard or read (e.g. the official recording)." };
    if (!str(form, "rights_holder")) return { error: "Credit the songwriter or performer in “Rights holder”." };
  }
  const id = str(form, "id") || null;
  const row = {
    song_id: songId,
    version_label: str(form, "version_label") || "Original",
    script: str(form, "script") === "latin" ? "latin" : "ethiopic",
    lines: rights === "link_only" ? [] : trimTrailingEmpty(lines(str(form, "lines"))),
    rights,
    rights_holder: str(form, "rights_holder") || null,
    permission_note: str(form, "permission_note") || null,
    external_url,
    source_id: str(form, "source_id") || null,
    contributor_name: str(form, "contributor_name") || null,
    verification_status: str(form, "verification_status") || "needs_review",
    is_published: form.get("is_published") === "on",
    ...(id ? {} : { submitted_by: session.userId }),
  };
  const res = id ? await sb.from("lyrics").update(row).eq("id", id) : await sb.from("lyrics").insert(row);
  if (res.error) return { error: res.error.message };
  revalidatePath(`/admin/songs/${songId}/lyrics`);
  revalidateTag("archive");
  revalidatePath("/", "layout");
  return { ok: true, message: "Lyric version saved." };
}

/**
 * One-step excerpt entry: Tigrinya lines (1–2), optional transliteration and
 * English translation, a commentary note, a credit and a source link.
 */
export async function saveExcerpt(songId: string, _p: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { error: DEMO_ERROR };
  const { sb, session } = await requireEditor();
  const ti = trimTrailingEmpty(lines(str(form, "lines_ti")));
  const la = trimTrailingEmpty(lines(str(form, "lines_la")));
  const en = trimTrailingEmpty(lines(str(form, "lines_en")));
  const note = str(form, "note");
  const credit = str(form, "rights_holder");
  const source = str(form, "external_url");
  const status = str(form, "verification_status") || "needs_review";
  const publish = form.get("is_published") === "on";
  const label = str(form, "version_label") || "Excerpt";

  if (ti.length === 0 || ti.some((l) => !l)) return { error: "Enter 1–2 lines of the excerpt in Tigrinya script, with no blank lines." };
  if (ti.length > MAX_EXCERPT_LINES) return { error: `An excerpt can be at most ${MAX_EXCERPT_LINES} lines.` };
  if (la.length > ti.length || en.length > ti.length) return { error: "Transliteration and translation can't have more lines than the excerpt." };
  if (!credit) return { error: "Credit the songwriter or performer." };
  if (!/^https?:\/\//.test(source)) return { error: "Add a link where the full song can be heard or read (e.g. the official recording)." };
  if (note.length < 20) return { error: "Add a short note on what the lines mean — excerpts are shared for commentary." };
  if (status === "verified" && en.length && !session.profile?.speaks_tigrinya)
    return { error: "Only reviewers marked as qualified Tigrinya speakers can verify a translation." };

  const base = {
    song_id: songId,
    version_label: label,
    rights: "short_excerpt",
    rights_holder: credit,
    permission_note: "Short excerpt quoted for commentary and translation.",
    external_url: source,
    contributor_name: str(form, "contributor_name") || null,
    verification_status: status,
    is_published: publish,
    submitted_by: session.userId,
  };
  const orig = await sb.from("lyrics").insert({ ...base, script: "ethiopic", lines: ti }).select("id").single();
  if (orig.error) return { error: orig.error.message };
  const cleanup = async (msg: string) => {
    await sb.from("lyrics").delete().eq("id", orig.data.id); // cascades to its translation
    return { error: msg };
  };
  if (la.length) {
    const r = await sb.from("lyrics").insert({ ...base, script: "latin", lines: la });
    if (r.error) return cleanup(r.error.message);
  }
  if (en.length) {
    const r = await sb.from("translations").insert({
      lyric_id: orig.data.id,
      language: "en",
      lines: en,
      translator_name: str(form, "translator_name") || str(form, "contributor_name") || null,
      is_original_work: true,
      verification_status: status,
      is_published: publish,
      ...(status === "verified" ? { reviewed_by: session.userId, reviewed_at: new Date().toISOString() } : {}),
    });
    if (r.error) return cleanup(r.error.message);
  }
  const ann = await sb.from("lyric_annotations").insert({
    song_id: songId,
    line_index: null,
    kind: "emotional_meaning",
    term_ti: null,
    term_translit: null,
    body: note,
    author_name: str(form, "contributor_name") || null,
    verification_status: status,
  });
  if (ann.error) return cleanup(ann.error.message);

  revalidatePath(`/admin/songs/${songId}/lyrics`);
  revalidateTag("archive");
  revalidatePath("/", "layout");
  return { ok: true, message: publish ? "Excerpt added and published." : "Excerpt added (unpublished)." };
}

export async function deleteLyric(songId: string, lyricId: string) {
  if (!isSupabaseConfigured) return;
  const { sb } = await requireEditor();
  await sb.from("lyrics").delete().eq("id", lyricId);
  revalidatePath(`/admin/songs/${songId}/lyrics`);
}

export async function saveTranslation(songId: string, _p: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { error: DEMO_ERROR };
  const { sb, session } = await requireEditor();
  const id = str(form, "id") || null;
  const status = str(form, "verification_status") || "needs_review";
  if (status === "verified" && !session.profile?.speaks_tigrinya)
    return { error: "Only reviewers marked as qualified Tigrinya speakers can verify translations (Admin → Users)." };
  const row = {
    lyric_id: str(form, "lyric_id"),
    language: "en",
    lines: trimTrailingEmpty(lines(str(form, "lines"))),
    translator_name: str(form, "translator_name") || null,
    is_original_work: form.get("is_original_work") === "on",
    verification_status: status,
    is_published: form.get("is_published") === "on",
    ...(status === "verified" ? { reviewed_by: session.userId, reviewed_at: new Date().toISOString() } : {}),
  };
  if (!row.lyric_id) return { error: "Choose the lyric version this translates." };
  const res = id ? await sb.from("translations").update(row).eq("id", id) : await sb.from("translations").insert(row);
  if (res.error) return { error: res.error.message };
  revalidatePath(`/admin/songs/${songId}/lyrics`);
  revalidateTag("archive");
  revalidatePath("/", "layout");
  return { ok: true, message: "Translation saved." };
}

export async function deleteTranslation(songId: string, id: string) {
  if (!isSupabaseConfigured) return;
  const { sb } = await requireEditor();
  await sb.from("translations").delete().eq("id", id);
  revalidatePath(`/admin/songs/${songId}/lyrics`);
}

export async function saveAnnotation(songId: string, _p: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { error: DEMO_ERROR };
  const { sb } = await requireEditor();
  const li = str(form, "line_index");
  const body = str(form, "body");
  if (!body) return { error: "Write the explanation." };
  const res = await sb.from("lyric_annotations").insert({
    song_id: songId,
    line_index: li === "" ? null : Math.max(0, Number(li) - 1),
    kind: str(form, "kind") || "expression",
    term_ti: str(form, "term_ti") || null,
    term_translit: str(form, "term_translit") || null,
    body,
    author_name: str(form, "author_name") || null,
    verification_status: str(form, "verification_status") || "needs_review",
  });
  if (res.error) return { error: res.error.message };
  revalidatePath(`/admin/songs/${songId}/lyrics`);
  revalidateTag("archive");
  revalidatePath("/", "layout");
  return { ok: true, message: "Note added." };
}

export async function deleteAnnotation(songId: string, id: string) {
  if (!isSupabaseConfigured) return;
  const { sb } = await requireEditor();
  await sb.from("lyric_annotations").delete().eq("id", id);
  revalidatePath(`/admin/songs/${songId}/lyrics`);
}

/* ─── Citations ────────────────────────────────────────────────────────── */

export async function addReference(entityType: string, entityId: string, backTo: string, _p: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { error: DEMO_ERROR };
  const { sb } = await requireEditor();
  const source_id = str(form, "source_id");
  if (!source_id) return { error: "Choose a source (create one under Sources first)." };
  const res = await sb.from("content_references").insert({
    source_id,
    entity_type: entityType,
    entity_id: entityId,
    field: str(form, "field") || null,
    locator: str(form, "locator") || null,
    note: str(form, "note") || null,
  });
  if (res.error) return { error: res.error.message };
  revalidatePath(backTo);
  revalidateTag("archive");
  revalidatePath("/", "layout");
  return { ok: true, message: "Citation added." };
}

export async function deleteReference(id: string, backTo: string) {
  if (!isSupabaseConfigured) return;
  const { sb } = await requireEditor();
  await sb.from("content_references").delete().eq("id", id);
  revalidatePath(backTo);
}

/* ─── Submissions moderation ───────────────────────────────────────────── */

export async function reviewSubmission(id: string, _p: ActionState, form: FormData): Promise<ActionState> {
  if (!isSupabaseConfigured) return { error: DEMO_ERROR };
  const { sb, session } = await requireEditor();
  const status = str(form, "status");
  if (!["approved", "rejected", "needs_info", "pending"].includes(status)) return { error: "Invalid status" };
  const res = await sb
    .from("submissions")
    .update({ status, review_note: str(form, "review_note") || null, reviewed_by: session.userId, reviewed_at: new Date().toISOString() })
    .eq("id", id);
  if (res.error) return { error: res.error.message };
  revalidatePath("/admin/submissions");
  revalidatePath("/admin");
  return { ok: true, message: `Marked ${status.replace("_", " ")}.` };
}

export async function getSubmissionFileUrl(path: string) {
  const { sb } = await requireEditor();
  const { data } = await sb.storage.from("submission-files").createSignedUrl(path, 300);
  return data?.signedUrl ?? null;
}

/* ─── Users (super admin) ──────────────────────────────────────────────── */

export async function updateUser(userId: string, form: FormData) {
  if (!isSupabaseConfigured) return;
  const { sb, session } = await requireSuperAdmin();
  const role = str(form, "role");
  if (!["super_admin", "editor", "contributor"].includes(role)) return;
  if (userId === session.userId && role !== "super_admin") return; // never lock yourself out
  await sb.from("users").update({ role, speaks_tigrinya: form.get("speaks_tigrinya") === "on" }).eq("id", userId);
  revalidatePath("/admin/users");
}
