"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, MessageCircle, PhoneOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { asArray } from "@/lib/api/client";
import { useToast } from "@/components/ui/toast";
import { useUserStore } from "@/lib/store/use-user-store";
import { waLink } from "@/lib/outreach/leads";

interface Lead { id: string; school: string; area: string; phone: string; note: string; status: string; sentAt: string }
const TABS = [
  { key: "new", label: "To send" },
  { key: "sent", label: "Sent" },
  { key: "replied", label: "Replied" },
  { key: "closed", label: "Closed" },
] as const;
type Tab = (typeof TABS)[number]["key"];
const DAILY_TARGET = 15;

export default function AdminOutreachPage() {
  const user = useUserStore((s) => s.user);
  const { toast } = useToast();
  const [items, setItems] = useState<Lead[] | null>(null);
  const [tab, setTab] = useState<Tab>("new");
  const [q, setQ] = useState("");
  const [opened, setOpened] = useState<string | null>(null);
  const [paste, setPaste] = useState("");

  const load = useCallback(() => {
    fetch("/api/admin/outreach").then((r) => r.json()).then((j) => setItems(j.ok ? asArray<Lead>(j.data.items) : [])).catch(() => setItems([]));
  }, []);
  useEffect(() => { load(); }, [load]);

  const setStatus = async (id: string, status: string) => {
    const res = await fetch(`/api/admin/outreach/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    if (!res.ok) return toast({ title: "Couldn't update", variant: "destructive" });
    setOpened(null);
    load();
  };
  const importList = async (body: unknown) => {
    const res = await fetch("/api/admin/outreach", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => null);
    if (!res.ok || !j?.ok) return toast({ title: "Couldn't add", description: j?.error?.message, variant: "destructive" });
    toast({ title: `${j.data.added} added`, description: `${j.data.existing} already there, ${j.data.rejected} skipped (not a mobile number)`, variant: "success" });
    setPaste("");
    load();
  };
  const addPasted = () => {
    // one school per line: "School name, 0803 123 4567" (area optional in the middle)
    const leads = paste.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
      const parts = l.split(/[,\t|]/).map((p) => p.trim());
      const phone = parts[parts.length - 1];
      return { school: parts[0], area: parts.length > 2 ? parts[1] : "", phone };
    });
    if (leads.length === 0) return;
    void importList({ leads });
  };

  const counts = useMemo(() => {
    const c = { new: 0, sent: 0, replied: 0, closed: 0, today: 0 };
    const start = new Date(); start.setHours(0, 0, 0, 0);
    for (const l of items ?? []) {
      if (l.status === "new") c.new++;
      else if (l.status === "sent") c.sent++;
      else if (l.status === "replied") c.replied++;
      else c.closed++;
      if (l.sentAt && new Date(l.sentAt) >= start) c.today++;
    }
    return c;
  }, [items]);

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (items ?? [])
      .filter((l) => (tab === "closed" ? l.status === "no_whatsapp" || l.status === "not_interested" : l.status === tab))
      .filter((l) => !term || l.school.toLowerCase().includes(term) || l.area.toLowerCase().includes(term))
      .sort((a, b) => (tab === "sent" ? b.sentAt.localeCompare(a.sentAt) : a.school.localeCompare(b.school)));
  }, [items, tab, q]);

  if (user && user.role !== "admin") return <p className="text-sm">This page is for admins.</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href="/admin" className="inline-flex min-h-[44px] items-center gap-1 text-sm font-semibold text-brand-700 dark:text-brand-300"><ArrowLeft className="h-4 w-4" /> Admin</Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">School WhatsApp outreach</h1>
        <p className="mt-1 text-sm text-muted-foreground">Tap Open WhatsApp, press Send in WhatsApp, come back and tap Mark sent. Aim for about {DAILY_TARGET} a day.</p>
      </div>

      <Card className="flex items-center justify-between gap-3 p-4">
        <div>
          <p className="text-sm font-semibold">Sent today: {counts.today} of {DAILY_TARGET}</p>
          <p className="text-xs text-muted-foreground">{counts.new} left to send · {counts.sent} sent · {counts.replied} replied</p>
        </div>
        <div className="h-2 w-24 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="h-full bg-brand-600" style={{ width: `${Math.min(100, (counts.today / DAILY_TARGET) * 100)}%` }} />
        </div>
      </Card>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter">
        {TABS.map((t) => (
          <button key={t.key} type="button" aria-pressed={tab === t.key} onClick={() => setTab(t.key)} className={`min-h-[44px] rounded-full border px-4 text-xs font-semibold ${tab === t.key ? "border-brand-600 bg-brand-600 text-white" : "border-border"}`}>
            {t.label} ({counts[t.key]})
          </button>
        ))}
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search schools" placeholder="Search school or area" className="min-h-[44px] w-full rounded-xl border border-border bg-background px-3 text-sm" />

      {items === null && <p className="text-sm text-muted-foreground">Loading…</p>}
      {items?.length === 0 && (
        <Card className="space-y-3 p-5 text-sm">
          <p>No schools yet. Load the starter list of schools with public numbers.</p>
          <Button onClick={() => void importList({ starter: true })}>Load starter list</Button>
        </Card>
      )}
      {items && items.length > 0 && shown.length === 0 && <Card className="p-5 text-sm text-muted-foreground">Nothing here.</Card>}

      {shown.map((l) => (
        <Card key={l.id} className="space-y-2 p-4">
          <div>
            <p className="font-semibold">{l.school}</p>
            <p className="text-xs text-muted-foreground">{l.area} · +{l.phone}{l.sentAt ? ` · sent ${l.sentAt.slice(0, 10)}` : ""}</p>
            {l.note && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">{l.note}</p>}
          </div>
          {l.status === "new" && (
            <div className="flex flex-wrap items-center gap-2">
              <a href={waLink(l.phone)} target="_blank" rel="noopener noreferrer" onClick={() => setOpened(l.id)} className="btn-gloss inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white">
                <MessageCircle className="h-4 w-4" /> Open WhatsApp
              </a>
              {opened === l.id && <Button size="sm" onClick={() => void setStatus(l.id, "sent")}><Check className="mr-1 h-4 w-4" /> Mark sent</Button>}
              <Button size="sm" variant="outline" onClick={() => void setStatus(l.id, "no_whatsapp")}><PhoneOff className="mr-1 h-4 w-4" /> Not on WhatsApp</Button>
            </div>
          )}
          {l.status === "sent" && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => void setStatus(l.id, "replied")}>Got a reply</Button>
              <Button size="sm" variant="outline" onClick={() => void setStatus(l.id, "not_interested")}><X className="mr-1 h-4 w-4" /> Not interested</Button>
              <Button size="sm" variant="outline" onClick={() => void setStatus(l.id, "new")}>Undo</Button>
            </div>
          )}
          {(l.status === "replied" || l.status === "no_whatsapp" || l.status === "not_interested") && (
            <Button size="sm" variant="outline" onClick={() => void setStatus(l.id, "new")}>Move back to To send</Button>
          )}
        </Card>
      ))}

      <Card className="space-y-2 p-4">
        <h2 className="text-sm font-semibold">Add more schools</h2>
        <p className="text-xs text-muted-foreground">Paste one per line: School name, Area, Number. Only Nigerian mobile numbers are kept.</p>
        <textarea value={paste} onChange={(e) => setPaste(e.target.value)} aria-label="Schools to add" rows={5} placeholder={"Grace Schools, Gbagada, 08023061195"} className="w-full rounded-xl border border-border bg-background p-3 text-sm" />
        <div className="flex gap-2">
          <Button onClick={addPasted} disabled={!paste.trim()}>Add to list</Button>
          {items && items.length > 0 && <Button variant="outline" onClick={() => void importList({ starter: true })}>Reload starter list</Button>}
        </div>
      </Card>
    </div>
  );
}
