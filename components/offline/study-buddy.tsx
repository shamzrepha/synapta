"use client";

import React from "react";
import { Cpu, Download, Loader2, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SourceBadge } from "@/components/offline/hybrid-assist";
import { useOnline } from "@/components/offline/offline-manager";
import { cn } from "@/lib/utils";
import { STUDY_BUDDY_ACTIONS, MAX_NOTES_CHARS, type StudyBuddyKind } from "@/lib/ai/hybrid-prompts";
import {
  getDeviceStatus,
  hybridErrorMessage,
  prepareOnDevice,
  runStudyBuddy,
  type DeviceStatus,
  type HybridPreference,
  type HybridResult,
} from "@/lib/ai/hybrid";

const PREFS: ReadonlyArray<{ value: HybridPreference; label: string }> = [
  { value: "auto", label: "Auto" },
  { value: "device", label: "On device" },
  { value: "cloud", label: "Cloud" },
];

const STATUS_COPY: Record<DeviceStatus, string> = {
  available: "Gemini Nano is ready on this device.",
  downloadable: "Gemini Nano can be downloaded to this device (one time).",
  downloading: "Gemini Nano is still downloading.",
  unavailable: "This device can't run Gemini Nano yet. Cloud Gemini will answer instead.",
  unsupported: "Use desktop Chrome 139+ to run on device. Cloud Gemini will answer instead.",
};

export function StudyBuddy() {
  const online = useOnline();
  const [notes, setNotes] = React.useState("");
  const [pref, setPref] = React.useState<HybridPreference>("auto");
  const [status, setStatus] = React.useState<DeviceStatus | null>(null);
  const [progress, setProgress] = React.useState<number | null>(null);
  const [busy, setBusy] = React.useState<StudyBuddyKind | null>(null);
  const [result, setResult] = React.useState<HybridResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let live = true;
    void getDeviceStatus().then((s) => {
      if (live) setStatus(s);
    });
    return () => {
      live = false;
    };
  }, []);

  const enableDevice = async () => {
    setError(null);
    setProgress(0);
    try {
      await prepareOnDevice((f) => setProgress(f));
    } catch {
      setError("The on-device model couldn't be prepared. Check Chrome's flag for the Prompt API, then retry.");
    } finally {
      setProgress(null);
      setStatus(await getDeviceStatus());
    }
  };

  const run = async (kind: StudyBuddyKind) => {
    if (!notes.trim()) {
      setError("Paste some notes first.");
      return;
    }
    setBusy(kind);
    setError(null);
    setResult(null);
    try {
      setResult(await runStudyBuddy(kind, notes, pref));
    } catch (e) {
      setError(hybridErrorMessage(e, pref));
    } finally {
      setBusy(null);
    }
  };

  const canEnable = status === "downloadable" || status === "downloading" || status === "available";

  return (
    <Card className="space-y-4 p-4 md:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight">
            <Sparkles className="h-5 w-5 text-brand-600" /> Study Buddy
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Runs on your phone or laptop when it can, so your notes stay private and it works with no data. Falls back to Gemini in the cloud when it can&apos;t.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-semibold",
            status === "available"
              ? "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300"
              : "border-slate-200/70 text-slate-600 dark:border-white/10 dark:text-slate-300",
          )}
        >
          <Cpu className="h-3.5 w-3.5" aria-hidden />
          {status ? STATUS_COPY[status] : "Checking this device…"}
        </span>
        {canEnable && status !== "available" && (
          <Button size="sm" variant="outline" onClick={enableDevice} disabled={progress !== null || !online}>
            {progress !== null ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
            {progress !== null ? `Downloading ${Math.round(progress * 100)}%` : "Enable on-device AI"}
          </Button>
        )}
      </div>

      {status === "unsupported" && (
        <p className="text-xs text-muted-foreground">
          To try on-device AI: open this page in desktop Chrome 139+, go to <span className="font-mono">chrome://flags/#prompt-api-for-gemini-nano-multimodal-input</span>, set it to Enabled, then relaunch.
        </p>
      )}

      <div>
        <label htmlFor="buddy-notes" className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
          Your notes
        </label>
        <textarea
          id="buddy-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={6}
          maxLength={MAX_NOTES_CHARS * 2}
          placeholder="Paste a page of notes, a definition list, or a worked example…"
          className="w-full resize-y rounded-lg border border-slate-200/70 bg-background p-3 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:border-white/10"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Where to run" className="inline-flex rounded-lg border border-slate-200/70 p-0.5 dark:border-white/10">
          {PREFS.map((p) => (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={pref === p.value}
              onClick={() => setPref(p.value)}
              className={cn(
                "min-h-[36px] rounded-md px-3 text-xs font-semibold transition-colors",
                pref === p.value ? "bg-brand-600 text-white dark:bg-brand-500" : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {STUDY_BUDDY_ACTIONS.map((a) => (
            <Button key={a.kind} size="sm" variant={a.kind === "summarize" ? "default" : "secondary"} onClick={() => run(a.kind)} disabled={busy !== null} title={a.hint}>
              {busy === a.kind && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {a.label}
            </Button>
          ))}
        </div>
      </div>

      <details className="rounded-lg border border-slate-200/70 p-3 text-sm dark:border-white/10">
        <summary className="cursor-pointer font-semibold">How this works</summary>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-muted-foreground">
          <li>
            <strong>On device:</strong> Chrome runs Gemini Nano on your own machine. Your notes never leave it, it costs no data, and it works offline once the model is downloaded.
          </li>
          <li>
            <strong>In the cloud:</strong> if your device can&apos;t run Gemini Nano, your notes are sent to Gemini through Firebase AI Logic to get the answer.
          </li>
          <li>
            <strong>Auto</strong> prefers your device and uses the cloud only when it has to. The badge on every answer shows where it really ran.
          </li>
        </ul>
      </details>

      <div aria-live="polite" className="space-y-2">
        {error && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm font-medium">{error}</p>}
        {result && (
          <div className="rounded-lg border border-slate-200/70 p-4 dark:border-white/10">
            <div className="mb-2">
              <SourceBadge result={result} />
            </div>
            <div className="whitespace-pre-wrap text-sm leading-relaxed">{result.text}</div>
          </div>
        )}
      </div>
    </Card>
  );
}
