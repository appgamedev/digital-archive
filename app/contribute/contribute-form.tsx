"use client";
import { useActionState, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { submitContribution, type SubmissionState } from "@/app/actions/submissions";
import { Button } from "@/components/ui/button";
import { cn, MAX_EXCERPT_LINES } from "@/lib/utils";

const TYPES = [
  ["missing_song", "Missing song", "A song that should be in the archive."],
  ["artist_info", "Artist information", "Biographical facts, with a source."],
  ["song_correction", "Song correction", "Fix a title, date, credit or other detail."],
  ["lyrics", "Lyrics", "Lyrics you own or have permission to publish."],
  ["translation", "English translation", "Your own translation of permitted lyrics, or a dictionary word."],
  ["historical_photo", "Historical photograph", "A photograph you have permission to share."],
  ["audio_reference", "Audio reference", "A link to an authorized recording."],
  ["personal_memory", "Personal memory", "What a song means to you or your family."],
] as const;

const RIGHTS_TYPES = new Set(["lyrics", "translation", "historical_photo", "audio_reference"]);
const FILE_TYPES = new Set(["historical_photo", "audio_reference", "lyrics"]);

type Opt = { id: string; label: string };

export function ContributeForm({ defaultType, defaultSong, defaultArtist, songs, artists }: { defaultType?: string; defaultSong?: string; defaultArtist?: string; songs: Opt[]; artists: Opt[] }) {
  const [type, setType] = useState<string>(TYPES.some((t) => t[0] === defaultType) ? defaultType! : "missing_song");
  const [rights, setRights] = useState("");
  const [state, action, pending] = useActionState<SubmissionState, FormData>(submitContribution, { ok: false, message: "" });
  const err = (k: string) => state.errors?.[k];

  if (state.ok) {
    return (
      <div className="card flex flex-col items-center p-12 text-center" role="status">
        <CheckCircle2 className="h-10 w-10 text-gold" />
        <h2 className="mt-4 text-3xl">{state.demo ? "Validated" : "Thank you"}</h2>
        <p className="mt-3 max-w-md text-muted">{state.message}</p>
        <Button className="mt-8" variant="outline" onClick={() => location.reload()}>Submit another</Button>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-7 p-6 md:p-8" noValidate>
      {state.message && !state.ok && <p role="alert" className="rounded-sm bg-red-700/10 p-3 text-sm text-red-800 dark:text-red-300">{state.message}</p>}
      {/* Honeypot */}
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

      <fieldset>
        <legend className="label">What would you like to contribute?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {TYPES.map(([v, l, d]) => (
            <label key={v} className={cn("cursor-pointer rounded-sm border p-3 text-sm transition-colors", type === v ? "border-accent bg-accent/5" : "border-line hover:border-gold")}>
              <input type="radio" name="type" value={v} checked={type === v} onChange={() => setType(v)} className="sr-only" />
              <span className="font-medium">{l}</span>
              <span className="mt-0.5 block text-xs text-muted">{d}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label="Short title" name="title" error={err("title")} required placeholder="e.g. Correct release year for …" />

      {type === "missing_song" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Song title in Tigrinya" name="extra_title_ti" lang="ti" error={err("extra_title_ti")} />
          <Field label="Title in Latin letters" name="extra_title_translit" />
          <Field label="Singer" name="extra_artist_name" />
          <Field label="Year (if known)" name="extra_year" placeholder="e.g. 1985 or c. 1980s" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Related song (optional)" name="song_id" options={songs} defaultValue={defaultSong} />
          <SelectField label="Related artist (optional)" name="artist_id" options={artists} defaultValue={defaultArtist} />
        </div>
      )}

      <div>
        <label className="label" htmlFor="body">
          {type === "lyrics" ? "Lyrics (one line per line; Tigrinya script preferred)" : type === "translation" ? "Translation (match the original line by line)" : type === "personal_memory" ? "Your memory" : "Details"}
        </label>
        <textarea id="body" name="body" lang={type === "lyrics" ? "ti" : undefined} className="field min-h-[180px]" placeholder={type === "song_correction" ? "What is wrong, what should it be, and how do you know?" : ""} />
        {err("body") && <p className="mt-1 text-xs text-red-700">{err("body")}</p>}
      </div>

      {type === "lyrics" && rights === "short_excerpt" && (
        <div className="space-y-4 rounded-sm border border-gold/40 p-4">
          <p className="text-sm text-muted">
            For an excerpt, put at most {MAX_EXCERPT_LINES} lines in the box above, add your translation and explain what they mean. Please check the words against the recording.
          </p>
          <div>
            <label className="label" htmlFor="extra_translation">English translation of those lines</label>
            <textarea id="extra_translation" name="extra_translation" rows={MAX_EXCERPT_LINES} className="field min-h-0" />
          </div>
          <div>
            <label className="label" htmlFor="extra_note">What the lines mean</label>
            <textarea id="extra_note" name="extra_note" className="field min-h-[80px]" />
            {err("extra_note") && <p className="mt-1 text-xs text-red-700">{err("extra_note")}</p>}
          </div>
        </div>
      )}

      {(RIGHTS_TYPES.has(type) || type === "missing_song") && (
        <Field label="Source URL (authorized source, recording, or reference)" name="source_url" type="url" placeholder="https://" error={err("source_url")} />
      )}

      {RIGHTS_TYPES.has(type) && (
        <fieldset className="space-y-3 rounded-sm border border-gold/40 p-4">
          <legend className="label px-1">Rights &amp; permission</legend>
          <select name="rights" value={rights} onChange={(e) => setRights(e.target.value)} className="field" aria-invalid={Boolean(err("rights"))}>
            <option value="">Choose one…</option>
            <option value="owned_by_submitter">I am the rights holder (writer / performer / photographer)</option>
            <option value="licensed">I have written permission from the rights holder</option>
            <option value="public_domain">The material is in the public domain</option>
            <option value="short_excerpt">A short excerpt (1–2 lines) with my translation and explanation</option>
            <option value="link_only">I&apos;m only sharing a link to an authorized source</option>
          </select>
          {err("rights") && <p className="text-xs text-red-700">{err("rights")}</p>}
          {rights && rights !== "public_domain" && rights !== "link_only" && rights !== "short_excerpt" && (
            <div>
              <label className="label" htmlFor="rights_statement">How do you hold or obtain permission?</label>
              <textarea id="rights_statement" name="rights_statement" className="field min-h-[80px]" placeholder="e.g. I wrote these lyrics; or: permission granted by … on … (email available on request)" />
              {err("rights_statement") && <p className="mt-1 text-xs text-red-700">{err("rights_statement")}</p>}
            </div>
          )}
        </fieldset>
      )}

      {FILE_TYPES.has(type) && (
        <div>
          <label className="label" htmlFor="attachment">Attachment (optional, max 8 MB)</label>
          <input id="attachment" name="attachment" type="file" accept="image/jpeg,image/png,image/webp,image/tiff,audio/mpeg,audio/mp4,audio/wav,application/pdf" className="block text-sm" />
          {err("attachment") && <p className="mt-1 text-xs text-red-700">{err("attachment")}</p>}
          <p className="mt-1 text-xs text-muted">Attachments are stored privately and seen only by editors.</p>
        </div>
      )}

      <div className="grid gap-4 border-t border-line pt-6 sm:grid-cols-2">
        <Field label="Your name (for credit)" name="contributor_name" />
        <Field label="Email (private, for follow-up)" name="contributor_email" type="email" error={err("contributor_email")} />
      </div>
      <div className="space-y-2 text-sm">
        <label className="flex items-start gap-2"><input type="checkbox" name="credit_publicly" defaultChecked className="mt-1" /> Credit me publicly if this is published.</label>
        <label className="flex items-start gap-2"><input type="checkbox" name="accuracy_consent" className="mt-1" /> The information is accurate to the best of my knowledge, and I have the right to share any material I am submitting.</label>
        {err("accuracy_consent") && <p className="text-xs text-red-700">{err("accuracy_consent")}</p>}
      </div>
      <Button type="submit" size="lg" disabled={pending}>{pending ? "Sending…" : "Submit for review"}</Button>
    </form>
  );
}

function Field({ label, name, error, ...rest }: { label: string; name: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <input id={name} name={name} className="field" aria-invalid={Boolean(error)} {...rest} />
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}

function SelectField({ label, name, options, defaultValue }: { label: string; name: string; options: Opt[]; defaultValue?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      <select id={name} name={name} defaultValue={defaultValue ?? ""} className="field">
        <option value="">—</option>
        {options.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
      </select>
    </div>
  );
}
