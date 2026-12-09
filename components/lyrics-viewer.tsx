"use client";
import { useMemo, useState } from "react";
import { ExternalLink, Download } from "lucide-react";
import { CopyButton } from "@/components/copy-button";
import { VerificationBadge } from "@/components/verification-badge";
import { cn, CARD_ALLOWED_RIGHTS, RIGHTS_LABEL } from "@/lib/utils";
import type { Annotation, LyricRights, VerificationStatus } from "@/lib/types";

export type LyricVersion = {
  label: string;
  rights: LyricRights;
  rightsHolder: string | null;
  contributor: string | null;
  externalUrl: string | null;
  status: VerificationStatus;
  original: string[];
  translit: string[];
  english: string[];
  translator: string | null;
  translationStatus: VerificationStatus | null;
};

type Mode = "all" | "ti" | "la" | "en";
const MODES: Array<{ id: Mode; label: string; lang?: string }> = [
  { id: "all", label: "Side by side" },
  { id: "ti", label: "ትግርኛ", lang: "ti" },
  { id: "la", label: "Transliteration" },
  { id: "en", label: "English" },
];

const KIND_LABEL: Record<Annotation["kind"], string> = {
  expression: "Romantic expression",
  metaphor: "Metaphor",
  cultural_reference: "Cultural reference",
  emotional_meaning: "Emotional meaning",
  untranslatable: "No direct English equivalent",
};

export function LyricsViewer({
  versions,
  annotations,
  songTitle,
  artistName,
  initialVersion = 0,
  initialLine = null,
}: {
  versions: LyricVersion[];
  annotations: Annotation[];
  songTitle: string;
  artistName: string;
  initialVersion?: number;
  initialLine?: number | null;
}) {
  const [vi, setVi] = useState(Math.min(Math.max(initialVersion, 0), versions.length - 1));
  const [mode, setMode] = useState<Mode>("all");
  const [active, setActive] = useState<number | null>(initialLine);
  const v = versions[vi];
  const rows = Math.max(v.original.length, v.translit.length, v.english.length);
  const lineNotes = useMemo(() => new Set(annotations.filter((a) => a.line_index !== null).map((a) => a.line_index)), [annotations]);
  const shown = annotations.filter((a) => active === null || a.line_index === active || a.line_index === null);

  const picker =
    versions.length > 1 ? (
      <label className="flex items-center gap-2 text-sm">
        <span className="text-muted">Version</span>
        <select
          className="field w-auto py-1"
          value={vi}
          onChange={(e) => {
            setVi(Number(e.target.value));
            setActive(null);
          }}
        >
          {versions.map((x, i) => (
            <option key={i} value={i}>
              {x.label}
              {x.rights === "short_excerpt" ? " (excerpt)" : ""}
            </option>
          ))}
        </select>
      </label>
    ) : null;

  if (v.rights === "link_only") {
    return (
      <div className="card p-6">
        {picker && <div className="mb-4">{picker}</div>}
        <p className="eyebrow mb-2">Lyrics</p>
        <p className="text-sm text-muted">
          The full text of this song is not reproduced here. Read it from an authorized source:
        </p>
        {v.externalUrl && (
          <a href={v.externalUrl} target="_blank" rel="noopener noreferrer" className="link-underline mt-3 inline-flex items-center gap-1 text-accent">
            Open authorized lyrics <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <div className="mt-4">
          <VerificationBadge status={v.status} />
        </div>
      </div>
    );
  }

  const cols: Array<{ id: Exclude<Mode, "all">; title: string; lines: string[] }> = [
    { id: "ti", title: "ትግርኛ · Tigrinya", lines: v.original },
    { id: "la", title: "Transliteration", lines: v.translit },
    { id: "en", title: "English", lines: v.english },
  ];
  const visible = cols.filter((c) => (mode === "all" ? c.lines.length > 0 : c.id === mode));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Lyric display" className="inline-flex rounded-full border border-line p-1">
          {MODES.map((m) => (
            <button
              key={m.id}
              role="tab"
              aria-selected={mode === m.id}
              lang={m.lang}
              onClick={() => setMode(m.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm transition-colors",
                mode === m.id ? "bg-accent text-accent-foreground" : "hover:text-accent",
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
        {picker}
      </div>

      {v.rights === "short_excerpt" && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-gold/50 bg-gold/5 px-4 py-3 text-sm">
          <p>
            <span className="font-medium">Excerpt</span> — {v.original.length === 1 ? "one line" : `${v.original.length} lines`} quoted for translation and
            commentary{v.rightsHolder ? `. © ${v.rightsHolder}` : ""}.
          </p>
          {v.externalUrl && (
            <a href={v.externalUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-accent hover:underline">
              Hear the full song <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
        <div role="tabpanel" className={cn("grid gap-8", visible.length === 3 && "md:grid-cols-3", visible.length === 2 && "md:grid-cols-2")}>
          {visible.map((c) => (
            <div key={c.id}>
              <h3 className="eyebrow mb-4 truncate">{c.title}</h3>
              {c.lines.length === 0 ? (
                <p className="text-sm italic text-muted">Not yet available. <a href="/contribute?type=translation" className="link-underline">Contribute one</a>.</p>
              ) : (
                <ol className="space-y-1">
                  {Array.from({ length: rows }).map((_, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => setActive(active === i ? null : i)}
                        aria-pressed={active === i}
                        className={cn(
                          "group relative flex min-h-[2.75rem] w-full items-center rounded-sm px-3 py-1 pr-6 text-left leading-snug transition-colors",
                          active === i ? "bg-gold/15" : "hover:bg-surface",
                          c.id === "ti" && "font-ethiopic text-xl [line-height:1.4]",
                          c.id === "la" && "italic",
                        )}
                        lang={c.id === "ti" ? "ti" : c.id === "la" ? "ti-Latn" : "en"}
                      >
                        {c.lines[i] ?? " "}
                        {lineNotes.has(i) && c.id !== "la" && (
                          <span className="absolute right-2 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-gold" aria-label="Has a note" />
                        )}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          ))}
        </div>

        <aside aria-label="Line notes" className="lg:sticky lg:top-24 lg:self-start">
          {active !== null && (
            <div className="mb-4 rounded-sm border border-gold/50 p-4">
              <p className="eyebrow mb-2">Line {active + 1}</p>
              {v.original[active] && (
                <p lang="ti" className="text-xl">
                  {v.original[active]}
                </p>
              )}
              {v.translit[active] && <p className="text-sm italic text-muted">{v.translit[active]}</p>}
              {v.english[active] && <p className="text-sm">“{v.english[active]}”</p>}
              <div className="mt-3 flex gap-4">
                {v.original[active] && <CopyButton text={v.original[active]} label="Copy Tigrinya" />}
                {CARD_ALLOWED_RIGHTS.has(v.rights) && v.original[active] && (
                  <LyricCardDownload
                    ti={v.original[active]}
                    la={v.translit[active]}
                    en={v.english[active]}
                    credit={`${songTitle} — ${artistName}`}
                  />
                )}
              </div>
            </div>
          )}
          <h3 className="eyebrow mb-3">Understanding the words</h3>
          {shown.length === 0 ? (
            <p className="text-sm text-muted">{active === null ? "No notes yet." : "No notes for this line. Tap another line or tap again to see all notes."}</p>
          ) : (
            <ul className="space-y-4">
              {shown.map((n) => (
                <li key={n.id} className="border-l-2 border-gold/60 pl-3">
                  <p className="text-[0.68rem] uppercase tracking-wider text-gold">
                    {KIND_LABEL[n.kind]}
                    {n.line_index !== null && ` · line ${n.line_index + 1}`}
                  </p>
                  {n.term_ti && (
                    <p className="mt-1">
                      <span lang="ti" className="font-serif text-lg">
                        {n.term_ti}
                      </span>
                      {n.term_translit && <span className="ml-2 text-sm italic text-muted">{n.term_translit}</span>}
                    </p>
                  )}
                  <p className="mt-1 text-sm leading-relaxed">{n.body}</p>
                  <div className="mt-1">
                    <VerificationBadge status={n.verification_status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      <footer className="mt-10 grid gap-3 border-t border-line pt-5 text-xs text-muted sm:grid-cols-2">
        <div>
          <p>
            <span className="font-medium text-foreground">Lyric rights:</span> {RIGHTS_LABEL[v.rights]}
            {v.rightsHolder && ` — ${v.rightsHolder}`}
          </p>
          {v.contributor && <p>Contributed by {v.contributor}</p>}
          <div className="mt-2">
            <VerificationBadge status={v.status} />
          </div>
        </div>
        {v.english.length > 0 && (
          <div>
            <p>
              <span className="font-medium text-foreground">Translation:</span> {v.translator ?? "Uncredited"}
            </p>
            {v.translationStatus && (
              <div className="mt-2">
                <VerificationBadge status={v.translationStatus} />
              </div>
            )}
          </div>
        )}
      </footer>
    </div>
  );
}

/** Renders a 1080×1350 lyric card on a canvas and downloads it as PNG. */
export function LyricCardDownload({ ti, la, en, credit }: { ti: string; la?: string; en?: string; credit: string }) {
  async function draw() {
    const W = 1080,
      H = 1350;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d")!;
    await document.fonts?.ready;
    g.fillStyle = "#2F0911";
    g.fillRect(0, 0, W, H);
    g.strokeStyle = "rgba(201,164,92,.5)";
    g.lineWidth = 2;
    g.strokeRect(48, 48, W - 96, H - 96);
    g.textAlign = "center";
    g.fillStyle = "#C9A45C";
    g.font = "500 26px Inter, sans-serif";
    g.fillText("ፍቕሪ · ERITREAN LOVE MUSIC ARCHIVE", W / 2, 130);
    g.fillStyle = "#FBF7EF";
    g.font = "96px 'Noto Serif Ethiopic', serif";
    wrap(g, ti, W / 2, 560, W - 220, 130);
    if (la) {
      g.font = "italic 44px 'Cormorant Garamond', serif";
      g.fillStyle = "#EDE2CB";
      wrap(g, la, W / 2, 800, W - 220, 56);
    }
    if (en) {
      g.font = "40px 'Cormorant Garamond', serif";
      g.fillStyle = "#D9BF7F";
      wrap(g, `“${en}”`, W / 2, 900, W - 220, 52);
    }
    g.font = "26px Inter, sans-serif";
    g.fillStyle = "rgba(251,247,239,.7)";
    g.fillText(credit, W / 2, H - 120, W - 200);
    const a = document.createElement("a");
    a.download = `fiqri-card-${Date.now()}.png`;
    a.href = c.toDataURL("image/png");
    a.click();
  }
  return (
    <button type="button" onClick={draw} className="inline-flex items-center gap-1 text-xs text-muted hover:text-accent">
      <Download className="h-3.5 w-3.5" /> Lyric card
    </button>
  );
}

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width > max && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  const start = y - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => g.fillText(l, x, start + i * lh));
}
