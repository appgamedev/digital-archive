"use client";
import { useActionState, useState } from "react";
import type { Field } from "@/lib/admin/entities";
import { STATUS_OPTIONS } from "@/lib/admin/entities";
import { saveEntity, type ActionState } from "@/app/admin/actions";
import { Button } from "@/components/ui/button";
import { cn, slugify } from "@/lib/utils";

type Opt = { id: string; label: string };

export function EntityForm({
  entityKey,
  id,
  fields,
  values,
  options,
  m2mValues,
  demo,
}: {
  entityKey: string;
  id: string | null;
  fields: Field[];
  values: Record<string, unknown>;
  options: Record<string, Opt[]>;
  m2mValues: Record<string, string[]>;
  demo: boolean;
}) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveEntity.bind(null, entityKey, id), {});
  const [slugSource, setSlugSource] = useState<Record<string, string>>({});
  const [slugTouched, setSlugTouched] = useState(Boolean(id));
  const [slugVal, setSlugVal] = useState<string>((values.slug as string) ?? "");

  return (
    <form action={action} className="space-y-6">
      {demo && <p className="rounded-sm border border-gold/50 bg-gold/10 p-3 text-sm">Demo mode — this form is read-only. Connect Supabase to edit.</p>}
      {state.error && <p role="alert" className="rounded-sm bg-red-700/10 p-3 text-sm text-red-800 dark:text-red-300">{state.error}</p>}
      {state.message && <p role="status" className="rounded-sm bg-emerald-700/10 p-3 text-sm">{state.message}</p>}
      <div className="grid gap-5 md:grid-cols-2">
        {fields.map((f) => {
          const v = values[f.name];
          const common = { id: f.name, name: f.name, required: f.required, disabled: demo };
          let input: React.ReactNode;
          switch (f.type) {
            case "textarea":
            case "markdown":
              input = <textarea {...common} defaultValue={(v as string) ?? ""} className={cn("field", f.type === "markdown" ? "min-h-[220px] font-mono text-[0.85rem]" : "min-h-[100px]")} />;
              break;
            case "number":
              input = <input {...common} type="number" defaultValue={(v as number) ?? ""} className="field" />;
              break;
            case "checkbox":
              input = <input id={f.name} name={f.name} type="checkbox" defaultChecked={Boolean(v)} disabled={demo} className="h-4 w-4" />;
              break;
            case "status":
              input = (
                <select {...common} defaultValue={(v as string) ?? "needs_review"} className="field">
                  {STATUS_OPTIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              );
              break;
            case "select":
              input = (
                <select {...common} defaultValue={(v as string) ?? ""} className="field">
                  <option value="">—</option>
                  {f.options!.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              );
              break;
            case "ref":
              input = (
                <select {...common} defaultValue={(v as string) ?? ""} className="field">
                  <option value="">—</option>
                  {(options[f.refTable!] ?? []).map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
                </select>
              );
              break;
            case "uuidlist":
            case "m2m": {
              const selected = new Set(f.type === "m2m" ? (m2mValues[f.name] ?? []) : ((v as string[]) ?? []));
              input = (
                <div className="max-h-56 overflow-y-auto rounded-sm border border-line p-2">
                  {(options[f.refTable!] ?? []).length === 0 && <p className="p-2 text-sm text-muted">Nothing to choose yet.</p>}
                  {(options[f.refTable!] ?? []).map((o) => (
                    <label key={o.id} className="flex items-center gap-2 rounded px-2 py-1 text-sm hover:bg-surface">
                      <input type="checkbox" name={f.name} value={o.id} defaultChecked={selected.has(o.id)} disabled={demo} />
                      <span lang="ti">{o.label}</span>
                    </label>
                  ))}
                </div>
              );
              break;
            }
            case "tags":
              input = <input {...common} defaultValue={((v as string[]) ?? []).join(", ")} className="field" />;
              break;
            case "datetime":
              input = <input {...common} type="datetime-local" defaultValue={v ? new Date(v as string).toISOString().slice(0, 16) : ""} className="field" />;
              break;
            case "image":
              input = (
                <div className="space-y-2">
                  {typeof v === "string" && v && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={v} alt="" className="h-24 w-24 rounded-sm object-cover" />
                  )}
                  <input {...common} required={false} defaultValue={(v as string) ?? ""} placeholder="Image URL (or upload below)" className="field" />
                  <input name={`${f.name}__file`} type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={demo} className="block text-sm" />
                </div>
              );
              break;
            case "slug":
              input = (
                <input
                  {...common}
                  value={slugTouched ? slugVal : slugify(slugSource[f.from!] ?? "") || slugVal}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlugVal(e.target.value);
                  }}
                  className="field font-mono text-sm"
                />
              );
              break;
            default:
              input = (
                <input
                  {...common}
                  lang={f.type === "ti" ? "ti" : undefined}
                  defaultValue={(v as string) ?? ""}
                  onChange={(e) => setSlugSource((s) => ({ ...s, [f.name]: e.target.value }))}
                  className={cn("field", f.type === "ti" && "font-ethiopic text-lg")}
                />
              );
          }
          return (
            <div key={f.name} className={cn(f.wide || f.type === "markdown" ? "md:col-span-2" : "", f.type === "checkbox" && "flex items-center gap-3")}>
              {f.type === "checkbox" ? (
                <>
                  {input}
                  <label htmlFor={f.name} className="text-sm">{f.label}</label>
                </>
              ) : (
                <>
                  <label htmlFor={f.name} className="label">{f.label}{f.required && <span className="text-accent"> *</span>}</label>
                  {input}
                </>
              )}
              {f.help && <p className="mt-1 text-xs text-muted">{f.help}</p>}
            </div>
          );
        })}
      </div>
      <div className="sticky bottom-0 -mx-6 flex gap-3 border-t border-line bg-background/95 px-6 py-4 backdrop-blur">
        <Button type="submit" disabled={pending || demo}>{pending ? "Saving…" : id ? "Save changes" : "Create"}</Button>
      </div>
    </form>
  );
}
