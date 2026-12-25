"use client";

import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RotateCcw,
  Save,
  Search,
  Type,
  X,
} from "lucide-react";
import {
  SITE_COPY_FIELDS,
  SITE_COPY_SECTIONS,
  getDefaultSiteCopy,
  type SiteCopyKey,
  type SiteCopyMap,
  type SiteCopySectionId,
  type SiteCopyState,
} from "@/lib/site-copy-config";
import { LiquidGlassButton } from "@/components/ui/LiquidGlassButton";

interface SiteCopyManagerProps {
  initialSiteCopy: SiteCopyState;
}

export function SiteCopyManager({ initialSiteCopy }: SiteCopyManagerProps) {
  const [savedState, setSavedState] = useState<SiteCopyState>(initialSiteCopy);
  const [draft, setDraft] = useState<SiteCopyMap>(initialSiteCopy.values);
  const [activeSection, setActiveSection] = useState<SiteCopySectionId | "all">("all");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [resettingAll, setResettingAll] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const defaults = useMemo(() => getDefaultSiteCopy(), []);

  const dirtyKeys = useMemo(() => {
    const keys: SiteCopyKey[] = [];
    for (const field of SITE_COPY_FIELDS) {
      if (draft[field.key].trim() !== savedState.values[field.key].trim()) {
        keys.push(field.key);
      }
    }
    return keys;
  }, [draft, savedState]);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SITE_COPY_SECTIONS.filter(
      (sec) => activeSection === "all" || sec.id === activeSection,
    )
      .map((sec) => {
        const fields = SITE_COPY_FIELDS.filter((f) => {
          if (f.section !== sec.id) return false;
          if (!q) return true;
          return (
            f.label.toLowerCase().includes(q) ||
            draft[f.key].toLowerCase().includes(q) ||
            sec.title.toLowerCase().includes(q)
          );
        });
        return { ...sec, fields };
      })
      .filter((sec) => sec.fields.length > 0);
  }, [activeSection, query, draft]);

  const handleFieldChange = (key: SiteCopyKey, value: string) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveChanges = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      const payload: Partial<Record<SiteCopyKey, string | null>> = {};
      for (const field of SITE_COPY_FIELDS) {
        const trimmed = draft[field.key].trim();
        payload[field.key] = trimmed.length > 0 ? trimmed : null;
      }

      const res = await fetch("/api/admin/site-copy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values: payload }),
      });

      const data = (await res.json()) as SiteCopyState & { error?: string };
      if (!res.ok || !data.values) {
        setError(data.error || "Unable to save website text.");
        return;
      }

      setSavedState({ values: data.values, overrides: data.overrides });
      setDraft(data.values);
      setSuccess(
        "All landing & boutique texts updated live cleanly across the public website.",
      );
    } catch {
      setError("Network error while saving website texts.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetField = async (key: SiteCopyKey, label: string) => {
    setError(null);
    setSuccess(null);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/site-copy", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ values: { [key]: null } }),
      });
      const data = (await res.json()) as SiteCopyState & { error?: string };
      if (!res.ok || !data.values) {
        setError(data.error || "Unable to reset field.");
        return;
      }
      setSavedState({ values: data.values, overrides: data.overrides });
      setDraft((prev) => ({ ...prev, [key]: data.values[key] }));
      setSuccess(`Restored "${label}" to its default text.`);
    } catch {
      setError("Network error while restoring field default.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetAll = async () => {
    setError(null);
    setSuccess(null);
    setResettingAll(true);
    try {
      const res = await fetch("/api/admin/site-copy", { method: "DELETE" });
      const data = (await res.json()) as SiteCopyState & { error?: string };
      if (!res.ok || !data.values) {
        setError(data.error || "Unable to reset all texts.");
        return;
      }
      setSavedState({ values: data.values, overrides: data.overrides });
      setDraft(data.values);
      setSuccess("Restored all landing page and website copy to HOUSE OF REVA defaults.");
    } catch {
      setError("Network error while resetting website texts.");
    } finally {
      setResettingAll(false);
    }
  };

  const customisedCount = Object.keys(savedState.overrides).length;

  return (
    <form onSubmit={handleSaveChanges} className="space-y-7">
      {/* Header & Save Bar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.28em] text-[#7A3B3A]">
            Content &amp; Typography Studio
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-semibold text-[#3A0706]">
            Website Text &amp; Landing Copy
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#7A3B3A]">
            Edit any headline, subtitle, section story, button label, or contact detail across the
            boutique whenever you like — updates appear immediately with full Liquid Glass design.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {customisedCount > 0 && (
            <button
              type="button"
              disabled={saving || resettingAll}
              onClick={handleResetAll}
              className="liquid-glass-subtle liquid-jelly inline-flex h-11 items-center gap-2 rounded-full px-4 text-xs font-medium uppercase tracking-[0.15em] text-[#491012] cursor-pointer disabled:opacity-50"
            >
              <span className="relative z-10 inline-flex items-center gap-2">
                {resettingAll ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                Reset All ({customisedCount})
              </span>
            </button>
          )}

          <LiquidGlassButton
            type="submit"
            variant="primary"
            size="md"
            disabled={saving || resettingAll}
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving Live...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Website Text
                {dirtyKeys.length > 0 ? ` (${dirtyKeys.length})` : ""}
              </>
            )}
          </LiquidGlassButton>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-[#491012]/40 bg-[#491012]/10 p-4 text-sm text-[#3A0706]"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#491012]" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-2xl border border-[#491012]/25 bg-[#FAF5F0]/90 p-4 text-sm text-[#3A0706]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#491012]" />
          <p>{success}</p>
        </div>
      )}

      {/* Search & Section Filter Pills */}
      <div className="liquid-glass-subtle rounded-[1.75rem] p-4 sm:p-5 space-y-4">
        <div className="relative w-full h-11">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#7A3B3A]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any text field (e.g. headline, Pune, WhatsApp, Maison)..."
            aria-label="Search website text fields"
            className="w-full h-11 min-h-[44px] rounded-full border border-[#491012]/15 bg-[#FAF5F0]/85 pl-11 pr-10 text-sm text-[#3A0706] placeholder:text-[#9E8978] focus:border-[#491012] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#7A3B3A] hover:text-[#491012] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveSection("all")}
            className={`liquid-jelly rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.14em] cursor-pointer ${
              activeSection === "all"
                ? "liquid-glass-dark text-[#FAF5F0]"
                : "liquid-glass-subtle text-[#491012]"
            }`}
          >
            <span className="relative z-10">All Sections</span>
          </button>
          {SITE_COPY_SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setActiveSection(sec.id)}
              className={`liquid-jelly rounded-full px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.14em] cursor-pointer ${
                activeSection === sec.id
                  ? "liquid-glass-dark text-[#FAF5F0]"
                  : "liquid-glass-subtle text-[#491012]"
              }`}
            >
              <span className="relative z-10">{sec.title}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Section Editors */}
      <div className="space-y-6">
        {filteredSections.map((sec) => (
          <section
            key={sec.id}
            className="liquid-glass-subtle rounded-[2rem] p-5 sm:p-7 space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#491012]/10 pb-3.5">
              <div>
                <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#3A0706]">
                  {sec.title}
                </h3>
                <p className="mt-0.5 text-xs sm:text-sm text-[#7A3B3A]">{sec.subtitle}</p>
              </div>
              <Type className="h-4 w-4 shrink-0 text-[#7A3B3A] mt-1" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              {sec.fields.map((field) => {
                const value = draft[field.key];
                const isCustomised =
                  Boolean(savedState.overrides[field.key]) ||
                  value.trim() !== defaults[field.key].trim();

                return (
                  <div
                    key={field.key}
                    className={`space-y-1.5 ${field.multiline ? "md:col-span-2" : ""}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={`copy-${field.key}`}
                        className="text-xs font-semibold uppercase tracking-[0.16em] text-[#491012]"
                      >
                        {field.label}
                      </label>
                      <div className="flex items-center gap-2">
                        {isCustomised && (
                          <span className="rounded-full bg-[#491012]/12 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#491012]">
                            Custom
                          </span>
                        )}
                        {Boolean(savedState.overrides[field.key]) && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => void handleResetField(field.key, field.label)}
                            aria-label={`Reset ${field.label}`}
                            className="liquid-glass-subtle liquid-jelly inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-[#491012] cursor-pointer"
                          >
                            <span className="relative z-10 inline-flex items-center gap-1">
                              <RotateCcw className="h-2.5 w-2.5" />
                              Reset
                            </span>
                          </button>
                        )}
                      </div>
                    </div>

                    {field.multiline ? (
                      <textarea
                        id={`copy-${field.key}`}
                        rows={3}
                        maxLength={1500}
                        value={value}
                        onChange={(e) => handleFieldChange(field.key, e.target.value)}
                        className="w-full rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/85 px-4 py-3 text-sm text-[#3A0706] leading-relaxed focus:border-[#491012] focus:outline-none resize-y"
                      />
                    ) : (
                      <input
                        id={`copy-${field.key}`}
                        type="text"
                        maxLength={1500}
                        value={value}
                        onChange={(e) => handleFieldChange(field.key, e.target.value)}
                        className="w-full h-11 rounded-2xl border border-[#491012]/20 bg-[#FAF5F0]/85 px-4 text-sm text-[#3A0706] focus:border-[#491012] focus:outline-none"
                      />
                    )}

                    {field.hint && (
                      <p className="text-[11px] text-[#7A3B3A]">{field.hint}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Bottom Save Strip */}
      <div className="flex justify-end pt-2">
        <LiquidGlassButton
          type="submit"
          variant="primary"
          size="lg"
          disabled={saving || resettingAll}
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving Website Text...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save All Website Text
            </>
          )}
        </LiquidGlassButton>
      </div>
    </form>
  );
}
