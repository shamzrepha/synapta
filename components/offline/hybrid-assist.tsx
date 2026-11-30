"use client";

import React from "react";
import { Cloud, Cpu, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { hybridErrorMessage, runHybrid, type HybridResult } from "@/lib/ai/hybrid";
import type { SelectionKind } from "@/lib/ai/hybrid-prompts";

export interface HybridAction {
  id: string;
  label: string;
  /** Builds the prompt lazily so selections/cards are read at click time. */
  prompt: () => string | null;
}

export function SourceBadge({ result }: { result: HybridResult }) {
  const onDevice = result.source === "on_device";
  return (
    <p
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-bold uppercase tracking-wide",
        onDevice ? "bg-teal-500/10 text-teal-700 dark:text-teal-300" : "bg-brand-500/10 text-brand-700 dark:text-brand-300",
      )}
    >
      {onDevice ? <Cpu className="h-3.5 w-3.5" aria-hidden /> : <Cloud className="h-3.5 w-3.5" aria-hidden />}
      {onDevice ? "Ran on your device · private · free" : "Ran in the cloud · Gemini"}
      <span className="font-mono normal-case text-muted-foreground">{result.ms} ms</span>
    </p>
  );
}

/**
 * Small row of single-turn AI actions backed by lib/ai/hybrid (on device when possible).
 * Always shows where the answer really ran. Remount with a `key` to clear the last answer.
 */
export function HybridAssist({ actions, className }: { actions: HybridAction[]; className?: string }) {
  const [busy, setBusy] = React.useState<string | null>(null);
  const [result, setResult] = React.useState<HybridResult | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const run = async (a: HybridAction) => {
    const prompt = a.prompt();
    if (!prompt) {
      setError("Select some text first.");
      return;
    }
    setBusy(a.id);
    setError(null);
    setResult(null);
    try {
      setResult(await runHybrid(prompt, "auto"));
    } catch (e) {
      setError(hybridErrorMessage(e, "auto"));
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex flex-wrap gap-2">
        {actions.map((a) => (
          <Button key={a.id} size="sm" variant="outline" onClick={() => void run(a)} disabled={busy !== null}>
            {busy === a.id && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {a.label}
          </Button>
        ))}
      </div>
      <div aria-live="polite" className="space-y-2">
        {error && <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2.5 text-xs font-medium">{error}</p>}
        {result && (
          <div className="rounded-lg border border-slate-200/70 p-3 dark:border-white/10">
            <div className="mb-1.5">
              <SourceBadge result={result} />
            </div>
            <div className="whitespace-pre-wrap text-sm leading-relaxed">{result.text}</div>
          </div>
        )}
      </div>
    </div>
  );
}

/** "Explain selection" / "Simplify" for text the student highlights on the page. */
export function SelectionAssist({ buildPrompt, className }: { buildPrompt: (kind: SelectionKind, text: string) => string; className?: string }) {
  const last = React.useRef("");
  React.useEffect(() => {
    const onChange = () => {
      const t = window.getSelection()?.toString().trim() ?? "";
      if (t) last.current = t;
    };
    document.addEventListener("selectionchange", onChange);
    return () => document.removeEventListener("selectionchange", onChange);
  }, []);
  return (
    <div className={className}>
      <p className="mb-1.5 text-[11px] text-muted-foreground">Highlight a passage above, then ask. Runs on your device when it can.</p>
      <HybridAssist
        actions={[
          { id: "explain", label: "Explain selection", prompt: () => (last.current ? buildPrompt("explain", last.current) : null) },
          { id: "simplify", label: "Simplify", prompt: () => (last.current ? buildPrompt("simplify", last.current) : null) },
        ]}
      />
    </div>
  );
}
