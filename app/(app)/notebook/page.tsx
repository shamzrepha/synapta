"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useToast } from "@/components/ui/toast";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarkdownRenderer } from "@/components/markdown/markdown-renderer";
import { FlipbookNotes } from "@/components/study/flipbook-notes";
import { FlipCard } from "@/components/ui/flip-card";
import { SelectionAssist } from "@/components/offline/hybrid-assist";
import { buildSelectionPrompt } from "@/lib/ai/hybrid-prompts";
import { ReadAloud } from "@/components/ui/read-aloud";
import { fireCelebration } from "@/components/game/confetti";
import { extractTextFromFile } from "@/lib/pdf/extractor";
import { cn } from "@/lib/utils";
import { useLiveChannel } from "@/lib/live/client";
import { NotebookBar, type NotebookMeta } from "@/components/notebook/notebook-bar";
import { OfflineDownloadButton } from "@/components/offline/download-button";
import { readPrefs, usePrefs } from "@/components/settings/use-prefs";
import { ClipPlayer, type ClipState } from "@/lib/audio/clip-player";
import {
  BookOpen,
  FileText,
  Upload,
  Plus,
  Trash2,
  CheckSquare,
  Square,
  Sparkles,
  Send,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  Layers,
  HelpCircle,
  FileCode,
  X,
  Eye,
  CheckCircle2,
  Headphones,
  Info,
  RefreshCw,
} from "lucide-react";

interface SourceItem {
  id: string;
  title: string;
  content: string;
  type: "pdf" | "note";
  wordCount: number;
  active: boolean;
  createdAt: string;
}

interface Citation {
  tag: string;
  sourceId: string;
  sourceTitle: string;
  excerpt: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  citations?: Citation[];
  authorName?: string | null;
}

const WELCOME: ChatMessage = {
  id: "welcome-msg",
  role: "model",
  text: "Welcome to your **Source-Grounded Notebook**! All answers are generated strictly using your active source materials with verifiable inline citations `[S1]`, `[S2]`. Ask anything or generate study artifacts in the studio panel.",
};

interface NotebookPayload {
  notebook: NotebookMeta & {
    studio: { studyGuide?: string; flashcards?: Flashcard[]; quiz?: QuizItem[]; podcast?: DeepDiveEpisode };
  };
  sources: Array<{ id: string; title: string; type: "pdf" | "note"; content: string; wordCount: number; createdAt: string | null }>;
  messages: Array<{ id: string; role: "user" | "model"; text: string; citations: Citation[]; authorName: string | null }>;
}

async function fetchNotebook(id: string): Promise<{ ok: true; data: NotebookPayload } | { ok: false; message: string }> {
  try {
    const lang = readPrefs().language;
    const j = await fetch(`/api/notebooks/${id}?lang=${encodeURIComponent(lang)}`).then((r) => r.json());
    return j.ok ? { ok: true, data: j.data } : { ok: false, message: j.error?.message || "Couldn't open notebook" };
  } catch {
    return { ok: false, message: "Couldn't open notebook" };
  }
}

async function jsonFetch(url: string, method: string, body?: unknown): Promise<{ ok: boolean; data?: Record<string, unknown>; error?: { message?: string } }> {
  try {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    return await r.json();
  } catch {
    return { ok: false, error: { message: "Network error" } };
  }
}

interface DialogueTurn {
  speaker: "Alex" | "Sam";
  text: string;
}

interface DeepDiveEpisode {
  title: string;
  overview: string;
  dialogue: DialogueTurn[];
}

interface Flashcard {
  front: string;
  back: string;
}

interface QuizItem {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export default function NotebookPage() {
  const { toast } = useToast();
  const [prefs] = usePrefs();

  // Mobile Segmented Tab State
  const [mobileTab, setMobileTab] = useState<"chat" | "sources" | "studio">("chat");

  // Sources State
  const [sources, setSources] = useState<SourceItem[]>([]);

  const [activeAddModal, setActiveAddModal] = useState(false);
  const [modalTab, setModalTab] = useState<"paste" | "upload">("paste");
  const [pasteTitle, setPasteTitle] = useState("");
  const [pasteContent, setPasteContent] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [readNote, setReadNote] = useState("");
  const [previewSource, setPreviewSource] = useState<SourceItem | null>(null);

  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [inputQuery, setInputQuery] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [activeCitationPopover, setActiveCitationPopover] = useState<Citation | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Studio / Artifacts State
  const [studioTab, setStudioTab] = useState<"deepdive" | "summary" | "flashcards" | "quiz">("deepdive");
  const [deepDiveEpisode, setDeepDiveEpisode] = useState<DeepDiveEpisode | null>(null);
  const [generatingPodcast, setGeneratingPodcast] = useState(false);

  // Audio Playback State (Google Voice Lab & Fallback)
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [studioVoiceEnabled, setStudioVoiceEnabled] = useState(true);
  const [loadingTurnAudio, setLoadingTurnAudio] = useState(false);
  const [podcastClips, setPodcastClips] = useState<ClipState[]>([]);
  const podcastPlayerRef = useRef<ClipPlayer | null>(null);

  // Study Guide, Flashcards, Quiz Artifacts State
  const [studyGuideMarkdown, setStudyGuideMarkdown] = useState<string | null>(null);
  const [generatingStudyGuide, setGeneratingStudyGuide] = useState(false);

  const [flashcardDeck, setFlashcardDeck] = useState<Flashcard[]>([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [generatingCards, setGeneratingCards] = useState(false);

  const [quizQuestions, setQuizQuestions] = useState<QuizItem[]>([]);
  const [selectedQuizAnswers, setSelectedQuizAnswers] = useState<Record<number, number>>({});
  const [generatingQuiz, setGeneratingQuiz] = useState(false);

  // Saved / shared notebook (null = unsaved scratch pad)
  const [nbId, setNbId] = useState<string | null>(null);
  const [nbMeta, setNbMeta] = useState<NotebookMeta | null>(null);
  const [listVersion, setListVersion] = useState(0);
  const canEdit = !nbMeta || nbMeta.role !== "viewer";
  const deactivatedRef = useRef<Set<string>>(new Set());

  const applyNotebook = useCallback((data: NotebookPayload) => {
    setNbMeta(data.notebook);
    setSources(
      data.sources.map((s) => ({
        id: s.id,
        title: s.title,
        content: s.content,
        type: s.type,
        wordCount: s.wordCount,
        active: !deactivatedRef.current.has(s.id),
        createdAt: s.createdAt ? new Date(s.createdAt).toLocaleDateString() : "",
      }))
    );
    setMessages([WELCOME, ...data.messages.map((m) => ({ id: m.id, role: m.role, text: m.text, citations: m.citations, authorName: m.authorName }))]);
    const studio = data.notebook.studio || {};
    setStudyGuideMarkdown((prev) => studio.studyGuide ?? prev);
    if (studio.flashcards) setFlashcardDeck((prev) => (prev.length === studio.flashcards!.length && prev[0]?.front === studio.flashcards![0]?.front ? prev : studio.flashcards!));
    if (studio.quiz) setQuizQuestions((prev) => (prev.length === studio.quiz!.length && prev[0]?.question === studio.quiz![0]?.question ? prev : studio.quiz!));
    if (studio.podcast) setDeepDiveEpisode((prev) => (prev?.title === studio.podcast!.title && prev?.dialogue?.[0]?.text === studio.podcast!.dialogue?.[0]?.text ? prev : studio.podcast!));
  }, []);

  const reloadNotebook = useCallback(() => {
    if (!nbId) return;
    fetchNotebook(nbId).then((r) => {
      if (r.ok) applyNotebook(r.data);
    });
  }, [nbId, applyNotebook]);

  useEffect(() => {
    if (nbId) reloadNotebook();
  }, [prefs.language, nbId, reloadNotebook]);

  const openNotebook = useCallback(
    (id: string | null) => {
      deactivatedRef.current = new Set();
      setNbId(id);
      window.history.replaceState(null, "", id ? `/notebook?nb=${id}` : "/notebook");
      if (!id) {
        setNbMeta(null);
        setSources([]);
        setMessages([WELCOME]);
        setStudyGuideMarkdown(null);
        setFlashcardDeck([]);
        setQuizQuestions([]);
        setDeepDiveEpisode(null);
        return;
      }
      fetchNotebook(id).then((r) => {
        if (r.ok) {
          setStudyGuideMarkdown(null);
          setFlashcardDeck([]);
          setQuizQuestions([]);
          setDeepDiveEpisode(null);
          applyNotebook(r.data);
        } else {
          toast({ title: "Couldn't open notebook", description: r.message, variant: "destructive" });
          setNbId(null);
          window.history.replaceState(null, "", "/notebook");
        }
      });
    },
    [applyNotebook, toast]
  );

  // Deep link: /notebook?nb=<id> (search results, share notifications)
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("nb");
    if (!id) return;
    const t = setTimeout(() => openNotebook(id), 0);
    return () => clearTimeout(t);
  }, [openNotebook]);

  // Live: another member added a source, asked the AI or saved a study set
  useLiveChannel(nbId ? `notebook:${nbId}` : null, reloadNotebook);

  const saveStudio = (studio: Record<string, unknown>) => {
    if (!nbId || !canEdit) return;
    jsonFetch(`/api/notebooks/${nbId}`, "PATCH", { studio }).then((j) => {
      if (!j.ok) toast({ title: "Not saved to notebook", description: j.error?.message, variant: "amber" });
    });
  };

  /** Adds a source locally (scratch) or to the saved notebook. Returns false when it failed. */
  const persistSource = async (src: SourceItem): Promise<boolean> => {
    if (!nbId) {
      setSources((prev) => [src, ...prev]);
      return true;
    }
    const j = await jsonFetch(`/api/notebooks/${nbId}/sources`, "POST", { title: src.title, type: src.type, content: src.content });
    if (!j.ok) {
      toast({ title: "Couldn't add source", description: j.error?.message, variant: "destructive" });
      return false;
    }
    reloadNotebook();
    return true;
  };

  const createNotebookFrom = async (title: string, course: string, fromScratch: boolean) => {
    const j = await jsonFetch("/api/notebooks", "POST", { title, course });
    if (!j.ok || !j.data?.id) {
      toast({ title: "Couldn't create notebook", description: j.error?.message, variant: "destructive" });
      return;
    }
    const id = String(j.data.id);
    if (fromScratch) {
      for (const s of sources.slice(0, 20).reverse()) {
        await jsonFetch(`/api/notebooks/${id}/sources`, "POST", { title: s.title, type: s.type, content: s.content });
      }
      const studio: Record<string, unknown> = {};
      if (studyGuideMarkdown) studio.studyGuide = studyGuideMarkdown;
      if (flashcardDeck.length) studio.flashcards = flashcardDeck;
      if (quizQuestions.length) studio.quiz = quizQuestions;
      if (deepDiveEpisode) studio.podcast = deepDiveEpisode;
      if (Object.keys(studio).length) await jsonFetch(`/api/notebooks/${id}`, "PATCH", { studio });
    }
    toast({ title: "Notebook created", description: `${title} · ${course}`, variant: "success" });
    setListVersion((v) => v + 1);
    openNotebook(id);
  };

  // Active Sources Helper
  const activeSources = sources.filter((s) => s.active);
  const totalWords = activeSources.reduce((acc, s) => acc + s.wordCount, 0);

  // Source Operations
  const toggleSourceActive = (id: string) => {
    const src = sources.find((s) => s.id === id);
    if (src?.active) deactivatedRef.current.add(id);
    else deactivatedRef.current.delete(id);
    setSources((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
    );
  };

  const removeSource = async (id: string) => {
    if (nbId) {
      const j = await jsonFetch(`/api/notebooks/${nbId}/sources/${id}`, "DELETE");
      if (!j.ok) {
        toast({ title: "Couldn't remove source", description: j.error?.message, variant: "destructive" });
        return;
      }
    }
    setSources((prev) => prev.filter((s) => s.id !== id));
    toast({ title: "Source Removed", description: "Source excluded from notebook." });
  };

  const handleAddPastedSource = async () => {
    if (!pasteTitle.trim() || !pasteContent.trim()) {
      toast({ title: "Incomplete", description: "Provide both a title and text.", variant: "destructive" });
      return;
    }

    const newSource: SourceItem = {
      id: `source-${Date.now()}`,
      title: pasteTitle.trim(),
      content: pasteContent.trim(),
      type: "note",
      wordCount: pasteContent.trim().split(/\s+/).length,
      active: true,
      createdAt: new Date().toLocaleDateString(),
    };

    if (!(await persistSource(newSource))) return;
    setPasteTitle("");
    setPasteContent("");
    setActiveAddModal(false);
    toast({ title: "Source Added", description: `Indexed ${newSource.wordCount} words.`, variant: "success" });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    try {
      const extractedText = await extractTextFromFile(file, (m) => setReadNote(m));
      if (!extractedText.trim()) {
        throw new Error("Unable to extract text content from file.");
      }

      const isPdf = file.name.toLowerCase().endsWith(".pdf");
      const newSource: SourceItem = {
        id: `source-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ""),
        content: extractedText,
        type: isPdf ? "pdf" : "note",
        wordCount: extractedText.split(/\s+/).length,
        active: true,
        createdAt: new Date().toLocaleDateString(),
      };

      if (!(await persistSource(newSource))) return;
      setActiveAddModal(false);
      toast({
        title: "File Processed",
        description: `Successfully extracted ${newSource.wordCount} words from ${file.name}.`,
        variant: "success",
      });
    } catch (err: unknown) {
      toast({
        title: "Extraction Error",
        description: err instanceof Error ? err.message : "Failed to process document.",
        variant: "destructive",
      });
    } finally {
      setUploadingFile(false);
      setReadNote("");
    }
  };

  // Chat Execution
  const handleSendChat = async (e?: React.FormEvent, directPrompt?: string) => {
    if (e) e.preventDefault();
    const query = directPrompt || inputQuery.trim();
    if (!query || isChatLoading) return;

    if (activeSources.length === 0) {
      toast({
        title: "No Active Sources",
        description: "Check at least one source document in the left pane to ground responses.",
        variant: "amber",
      });
      return;
    }

    setInputQuery("");
    const userMsg: ChatMessage = { id: `user-msg-${messages.length + 1}`, role: "user", text: query };
    setMessages((prev) => [...prev, userMsg]);
    setIsChatLoading(true);

    try {
      const res = await fetch("/api/notebook/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          sources: activeSources.map((s) => ({ id: s.id, title: s.title, content: s.content })),
          history: messages.slice(-4).map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const json = await res.json();
      if (json.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `model-msg-${prev.length + 1}`,
            role: "model",
            text: json.data.answer,
            citations: json.data.citations,
          },
        ]);
        // Shared history: every member of a saved notebook sees the Q&A
        if (nbId && canEdit) {
          jsonFetch(`/api/notebooks/${nbId}/messages`, "POST", {
            question: query,
            answer: json.data.answer,
            citations: Array.isArray(json.data.citations) ? json.data.citations.slice(0, 40) : [],
          });
        }
      } else {
        toast({
          title: "Synthesizer Notice",
          description: json.error?.message || "Failed to generate grounded response.",
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: "Connection Error", description: "Failed to connect to notebook AI.", variant: "destructive" });
    } finally {
      setIsChatLoading(false);
      setTimeout(() => chatBottomRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  };

  // Deep Dive Podcast Generation
  const handleGeneratePodcast = async () => {
    if (activeSources.length === 0) {
      toast({ title: "No Sources", description: "Select active sources first.", variant: "amber" });
      return;
    }

    setGeneratingPodcast(true);
    stopAudio();

    try {
      const res = await fetch("/api/notebook/discussion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sources: activeSources.map((s) => ({ id: s.id, title: s.title, content: s.content })),
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setDeepDiveEpisode(json.data);
        saveStudio({ podcast: json.data });
        setCurrentTurnIndex(0);
        toast({ title: "Podcast ready", description: "Voicing the first lines now — press play any time; the rest load while you listen.", variant: "success" });
      } else {
        toast({ title: "Error", description: json.error?.message || "Failed to generate podcast.", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error", description: "Failed to generate Deep Dive.", variant: "destructive" });
    } finally {
      setGeneratingPodcast(false);
    }
  };

  // Podcast audio: every line is fetched in the background (3 at a time) as soon as the script exists,
  // then played gaplessly like a live stream. Lines are cached on the server, so other learners
  // playing the same script get them instantly.
  const episodeKey = deepDiveEpisode ? `${prefs.language}:${deepDiveEpisode.title}:${deepDiveEpisode.dialogue.length}:${deepDiveEpisode.dialogue[0]?.text.slice(0, 30)}` : "";
  const dialogueRef = useRef<DialogueTurn[]>([]);
  useEffect(() => {
    dialogueRef.current = deepDiveEpisode?.dialogue || [];
  });
  useEffect(() => {
    if (!deepDiveEpisode) return;
    const dialogue = deepDiveEpisode.dialogue;
    const player = new ClipPlayer({
      count: dialogue.length,
      fetchClip: async (i) => {
        if (!studioVoiceEnabled) return null; // "Browser TTS" mode: every line is read by the device voices
        try {
          const body = JSON.stringify({ text: dialogue[i].text, speaker: dialogue[i].speaker, binary: true, lang: prefs.language });
          let res = await fetch("/api/notebook/voice", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
          });
          if (!res.ok && res.status === 503) {
            await new Promise((r) => setTimeout(r, 1500));
            res = await fetch("/api/notebook/voice", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body,
            });
          }
          return res.ok ? await res.arrayBuffer() : null;
        } catch {
          return null;
        }
      },
      onIndex: setCurrentTurnIndex,
      onBuffering: setLoadingTurnAudio,
      onEnd: () => {
        setIsPlayingAudio(false);
        setCurrentTurnIndex(0);
      },
      onStatus: () => setPodcastClips(Array.from({ length: dialogue.length }, (_, i) => player.statusOf(i))),
    });
    podcastPlayerRef.current = player;
    if (!readPrefs().dataSaver) player.preload(0);
    return () => {
      player.dispose();
      if (podcastPlayerRef.current === player) podcastPlayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [episodeKey, studioVoiceEnabled]);

  const startPlaybackAt = (index: number) => {
    const p = podcastPlayerRef.current;
    if (!p) return;
    p.setRate(playbackSpeed);
    setIsPlayingAudio(true);
    p.jump(index);
  };

  const togglePlayAudio = () => {
    const p = podcastPlayerRef.current;
    if (!p) return;
    if (isPlayingAudio) {
      p.pause();
      setIsPlayingAudio(false);
    } else if (p.isPaused) {
      p.resume();
      setIsPlayingAudio(true);
    } else {
      startPlaybackAt(currentTurnIndex);
    }
  };

  const stopAudio = () => {
    podcastPlayerRef.current?.stop();
    setIsPlayingAudio(false);
    setCurrentTurnIndex(0);
  };

  // Studio Artifacts Generation
  const handleGenerateStudyGuide = async () => {
    if (activeSources.length === 0) return;
    setGeneratingStudyGuide(true);
    try {
      const res = await fetch("/api/notebook/artifacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "summary",
          sources: activeSources.map((s) => ({ id: s.id, title: s.title, content: s.content })),
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setStudyGuideMarkdown(json.data.markdown);
        saveStudio({ studyGuide: json.data.markdown });
      }
    } finally {
      setGeneratingStudyGuide(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    if (activeSources.length === 0) return;
    setGeneratingCards(true);
    try {
      const res = await fetch("/api/notebook/artifacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "flashcards",
          sources: activeSources.map((s) => ({ id: s.id, title: s.title, content: s.content })),
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setFlashcardDeck(json.data.cards);
        saveStudio({ flashcards: json.data.cards });
        setCurrentCardIndex(0);
        setIsCardFlipped(false);
      }
    } finally {
      setGeneratingCards(false);
    }
  };

  const handleGenerateQuiz = async () => {
    if (activeSources.length === 0) return;
    setGeneratingQuiz(true);
    try {
      const res = await fetch("/api/notebook/artifacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "quiz",
          sources: activeSources.map((s) => ({ id: s.id, title: s.title, content: s.content })),
        }),
      });
      const json = await res.json();
      if (json.ok) {
        setQuizQuestions(json.data.questions);
        saveStudio({ quiz: json.data.questions });
        setSelectedQuizAnswers({});
      }
    } finally {
      setGeneratingQuiz(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">Source-Grounded Studio</Badge>
            <Badge variant="emerald" className="text-xs">NotebookLM Architecture</Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white mt-1">
            Research Notebook & Deep Dive Studio
          </h1>
          <p className="text-xs text-slate-500">
            Ingest PDFs, notes, and research materials &bull; Grounded Q&A with verifiable citations &bull; 2-Host Audio Discussions
          </p>
        </div>

        <div className="flex items-center gap-2">
          {nbId && <OfflineDownloadButton url={`/api/notebooks/${nbId}`} title={nbMeta?.title || "Notebook"} />}
          {canEdit && (
            <Button size="sm" onClick={() => setActiveAddModal(true)} className="text-xs">
              <Plus className="h-4 w-4 mr-1" /> Add Source Document
            </Button>
          )}
        </div>
      </div>

      <NotebookBar
        meta={nbMeta}
        listVersion={listVersion}
        hasScratch={sources.length > 0}
        onSelect={openNotebook}
        onCreate={createNotebookFrom}
        onDeleted={() => {
          setListVersion((v) => v + 1);
          openNotebook(null);
        }}
        onMembersChanged={() => {
          reloadNotebook();
          setListVersion((v) => v + 1);
        }}
      />
      {nbMeta?.role === "viewer" && (
        <p className="text-xs rounded-xl bg-amber-500/10 text-amber-800 dark:text-amber-300 px-3 py-2">
          View-only: you can read sources, ask questions and study, but answers and new sources aren&apos;t saved to this notebook.
        </p>
      )}

      {/* MOBILE SEGMENTED TAB BAR (Below lg) */}
      <div className="lg:hidden sticky top-0 z-30 bg-background/95  pb-2 pt-1 border-b border-slate-200 dark:border-slate-800">
        <div className="grid grid-cols-3 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMobileTab("chat")}
            className={cn(
              "py-2 rounded-lg transition-all text-center min-h-[44px] flex items-center justify-center gap-1.5",
              mobileTab === "chat"
                ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("sources")}
            className={cn(
              "py-2 rounded-lg transition-all text-center min-h-[44px] flex items-center justify-center gap-1.5",
              mobileTab === "sources"
                ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Sources ({sources.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("studio")}
            className={cn(
              "py-2 rounded-lg transition-all text-center min-h-[44px] flex items-center justify-center gap-1.5",
              mobileTab === "studio"
                ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Studio</span>
          </button>
        </div>
      </div>

      {/* 3-PANE NOTEBOOK WORKSPACE LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT PANE: SOURCES LIBRARY (3 Cols) */}
        <div className={cn("lg:col-span-3 space-y-3", mobileTab !== "sources" && "hidden lg:block")}>
          <Card className="p-4 border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800 mb-3">
              <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 dark:text-slate-100">
                <BookOpen className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                <span>Sources Library ({sources.length})</span>
              </div>
              <Badge variant="secondary" className="text-[10px]">
                {totalWords.toLocaleString()} Words Active
              </Badge>
            </div>

            {sources.length === 0 ? (
              <div className="text-center py-8 space-y-2 border border-dashed rounded-xl border-slate-200 dark:border-slate-800">
                <FileText className="h-6 w-6 text-slate-400 mx-auto" />
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">No sources indexed</p>
                <Button size="sm" variant="outline" onClick={() => setActiveAddModal(true)} className="text-[11px]">
                  Add PDF or Notes
                </Button>
              </div>
            ) : (
              <div className="space-y-2 max-h-[580px] overflow-y-auto pr-1">
                {sources.map((src) => (
                  <div
                    key={src.id}
                    className={`p-3 rounded-xl border transition-all ${
                      src.active
                        ? "border-brand-500/40 bg-brand-50/40 dark:bg-brand-950/20"
                        : "border-slate-200 dark:border-slate-800 opacity-60 bg-slate-50/50 dark:bg-slate-900/40"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        onClick={() => toggleSourceActive(src.id)}
                        className="flex items-start gap-2 text-left min-w-0"
                      >
                        {src.active ? (
                          <CheckSquare className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {src.title}
                          </p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                            <span className="uppercase font-mono">{src.type}</span>
                            <span>&bull;</span>
                            <span>{src.wordCount} words</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => setPreviewSource(src)}
                          title="Preview Text"
                          className="h-6 w-6 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        {canEdit && <button
                          onClick={() => removeSource(src.id)}
                          title="Delete Source"
                          className="h-6 w-6 rounded-md hover:bg-rose-100 dark:hover:bg-rose-950 flex items-center justify-center text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* CENTER PANE: GROUNDED CHAT & CITATIONS (5 Cols) */}
        <div className={cn("lg:col-span-5 space-y-3", mobileTab !== "chat" && "hidden lg:block")}>
          <Card className="flex flex-col h-[calc(100dvh-13rem)] lg:h-[680px] border-slate-200 dark:border-slate-800">
            {/* Grounding Header */}
            <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Grounded Synthesis Engine
                </span>
              </div>
              <Badge variant="outline" className="text-[10px]">
                {activeSources.length} Source{activeSources.length === 1 ? "" : "s"} Grounded
              </Badge>
            </div>

            {/* Message History */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}
                >
                  {m.role === "user" && m.authorName && nbMeta?.members && nbMeta.members.length > 1 && (
                    <span className="text-[10px] text-slate-400 mb-0.5 px-1">{m.authorName}</span>
                  )}
                  <div
                    className={`max-w-[90%] rounded-2xl p-4 text-xs ${
                      m.role === "user"
                        ? "bg-brand-600 text-white shadow-sm"
                        : "bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                    }`}
                  >
                    <MarkdownRenderer localized content={m.text} />

                    {/* Citations Tag Row */}
                    {m.citations && m.citations.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800 flex flex-wrap gap-1.5 items-center">
                        <span className="text-[10px] text-slate-400 font-semibold mr-1">
                          Citations:
                        </span>
                        {m.citations.map((c, i) => (
                          <button
                            key={i}
                            onClick={() => setActiveCitationPopover(c)}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-500/10 hover:bg-brand-500/20 text-brand-700 dark:text-brand-300 border border-brand-500/30 text-[10px] font-mono font-bold transition-all"
                            title={`Inspect ${c.tag} excerpt`}
                          >
                            <span>{c.tag}</span>
                            <span className="truncate max-w-[80px] font-normal opacity-80">
                              {c.sourceTitle}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}

              {isChatLoading && (
                <div className="flex items-center gap-2 text-xs text-slate-400 italic">
                  <Sparkles className="h-4 w-4 animate-spin text-brand-500" />
                  <span>Synthesizing source-grounded response with citations...</span>
                </div>
              )}

              <div ref={chatBottomRef} />
            </div>

            {/* Suggested Prompts Pill Row (when only welcome message) */}
            {messages.length === 1 && (
              <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
                {[
                  "What is the mathematical definition of cutoff frequency?",
                  "Explain Joule heating and power dissipation",
                  "How does a digital half-adder calculate sum and carry?",
                ].map((prompt, i) => (
                  <button
                    key={i}
                    onClick={() => handleSendChat(undefined, prompt)}
                    className="text-[11px] px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-brand-500 hover:text-brand-600 transition-all text-left"
                  >
                    &ldquo;{prompt}&rdquo;
                  </button>
                ))}
              </div>
            )}

            {/* Input Bar */}
            <form onSubmit={handleSendChat} className="p-3 border-t border-slate-100 dark:border-slate-800 flex gap-2">
              <Input
                placeholder="Ask anything grounded in your source materials..."
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                disabled={isChatLoading || activeSources.length === 0}
                className="h-11 text-base md:text-xs"
              />
              <Button
                type="submit"
                disabled={!inputQuery.trim() || isChatLoading || activeSources.length === 0}
                size="sm"
                className="shrink-0"
              >
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </Card>
        </div>

        {/* RIGHT PANE: STUDIO & ARTIFACTS (4 Cols) */}
        <div className={cn("lg:col-span-4 space-y-3", mobileTab !== "studio" && "hidden lg:block")}>
          <Card className="min-h-[500px] lg:h-[680px] flex flex-col border-slate-200 dark:border-slate-800">
            {/* Studio Navigation Tabs */}
            <div className="p-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1 overflow-x-auto bg-slate-50/50 dark:bg-slate-900/50">
              <button
                onClick={() => setStudioTab("deepdive")}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  studioTab === "deepdive"
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                }`}
              >
                <Headphones className="h-3.5 w-3.5" /> Deep Dive
              </button>

              <button
                onClick={() => setStudioTab("summary")}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  studioTab === "summary"
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                }`}
              >
                <FileCode className="h-3.5 w-3.5" /> Guide
              </button>

              <button
                onClick={() => setStudioTab("flashcards")}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  studioTab === "flashcards"
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                }`}
              >
                <Layers className="h-3.5 w-3.5" /> Cards
              </button>

              <button
                onClick={() => setStudioTab("quiz")}
                className={`flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  studioTab === "quiz"
                    ? "bg-brand-600 text-white"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900"
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" /> Quiz
              </button>
            </div>

            {/* TAB CONTENT CONTAINER */}
            <div className="flex-1 overflow-y-auto p-4">
              {/* TAB 1: 2-HOST DEEP DIVE PODCAST */}
              {studioTab === "deepdive" && (
                <div className="space-y-4">
                  {!deepDiveEpisode ? (
                    <div className="text-center py-12 space-y-3 border border-dashed rounded-2xl border-slate-200 dark:border-slate-800 p-6">
                      <div className="h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
                        <Headphones className="h-6 w-6" />
                      </div>
                      <h4 className="font-bold text-sm text-slate-800 dark:text-slate-200">
                        2-Host Audio Deep Dive
                      </h4>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Transform your source documents into an engaging back-and-forth conversation between <strong>Alex</strong> and <strong>Sam</strong> with live browser speech playback!
                      </p>
                      <Button
                        size="sm"
                        onClick={handleGeneratePodcast}
                        isLoading={generatingPodcast}
                        disabled={activeSources.length === 0}
                        className="text-xs max-w-full whitespace-normal h-auto py-2"
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-1.5" /> Generate Deep Dive Audio
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Audio Player Widget */}
                      <div className="p-4 rounded-2xl border border-brand-500/30 bg-brand-50/40 dark:bg-brand-950/20 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400 block">
                              Now Playing Deep Dive
                            </span>
                            <h4 className="font-extrabold text-sm text-slate-900 dark:text-slate-100">
                              {deepDiveEpisode.title}
                            </h4>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setStudioVoiceEnabled((v) => !v)}
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold transition-colors flex items-center gap-1 ${
                                studioVoiceEnabled
                                  ? "bg-brand-600 text-white shadow-sm"
                                  : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                              }`}
                            >
                              <Sparkles className="h-2.5 w-2.5" />
                              {studioVoiceEnabled ? "Studio Neural Voice" : "Browser TTS"}
                            </button>
                            <Badge variant="emerald" className="text-[10px]">
                              {deepDiveEpisode.dialogue.length} Turns
                            </Badge>
                          </div>
                        </div>

                        {/* Player Controls Bar */}
                        <div className="flex items-center justify-between gap-3 pt-2 border-t border-brand-500/20">
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={togglePlayAudio}
                              className="h-8 px-3 text-xs"
                            >
                              {isPlayingAudio ? (
                                <>
                                  <Pause className="h-3.5 w-3.5 mr-1" /> Pause
                                </>
                              ) : (
                                <>
                                  <Play className="h-3.5 w-3.5 mr-1" /> Play Audio
                                </>
                              )}
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={stopAudio}
                              className="h-8 px-2 text-xs"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </Button>
                            {loadingTurnAudio && (
                              <span className="text-[10px] text-brand-600 dark:text-brand-400 flex items-center gap-1 font-mono">
                                <RefreshCw className="h-2.5 w-2.5 animate-spin" /> Voicing this line…
                              </span>
                            )}
                            {!loadingTurnAudio && studioVoiceEnabled && podcastClips.length > 0 && podcastClips.some((c) => c === "loading") && (
                              <span className="text-[10px] text-slate-500 font-mono">
                                {podcastClips.filter((c) => c === "ready").length}/{podcastClips.length} lines ready
                              </span>
                            )}
                          </div>

                          {/* Speed Toggle */}
                          <div className="flex items-center gap-1 text-[11px] font-mono text-slate-500">
                            {[1.0, 1.25, 1.5].map((speed) => (
                              <button
                                key={speed}
                                onClick={() => {
                                  setPlaybackSpeed(speed);
                                  podcastPlayerRef.current?.setRate(speed);
                                }}
                                className={`px-1.5 py-0.5 rounded ${
                                  playbackSpeed === speed
                                    ? "bg-brand-600 text-white font-bold"
                                    : "hover:bg-slate-200 dark:hover:bg-slate-800"
                                }`}
                              >
                                {speed}x
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Live Dialogue Transcript */}
                      <div className="space-y-2.5">
                        <span className="text-[10px] uppercase font-bold text-slate-400 block">
                          Conversation Transcript
                        </span>
                        {deepDiveEpisode.dialogue.map((turn, i) => {
                          const isCurrent = currentTurnIndex === i && isPlayingAudio;
                          return (
                            <div
                              key={i}
                              onClick={() => startPlaybackAt(i)}
                              className={`p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                                isCurrent
                                  ? "border-brand-500 bg-brand-50 dark:bg-brand-950/40 shadow-sm"
                                  : "border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-900"
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span
                                  className={`font-bold text-[11px] ${
                                    turn.speaker === "Alex"
                                      ? "text-brand-600 dark:text-brand-400"
                                      : "text-amber-600 dark:text-amber-400"
                                  }`}
                                >
                                  {turn.speaker} {turn.speaker === "Alex" ? "(Host 1)" : "(Host 2)"}
                                </span>
                                {isCurrent && (
                                  <span className="flex items-center gap-1 text-[10px] text-brand-600 dark:text-brand-400 font-bold">
                                    <Volume2 className="h-3 w-3 animate-pulse" /> Speaking
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                                {turn.text}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: STUDY GUIDE */}
              {studioTab === "summary" && (
                <div className="space-y-4">
                  {!studyGuideMarkdown ? (
                    <div className="text-center py-12 space-y-3">
                      <FileCode className="h-8 w-8 text-slate-400 mx-auto" />
                      <h4 className="font-bold text-sm">Synthesize Comprehensive Study Guide</h4>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto">
                        Extract key theorems, definitions, and mathematical formulations from your active sources.
                      </p>
                      <Button
                        size="sm"
                        onClick={handleGenerateStudyGuide}
                        isLoading={generatingStudyGuide}
                        className="text-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-1" /> Generate Study Guide
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-xs font-bold">Source Study Guide</span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleGenerateStudyGuide}
                          isLoading={generatingStudyGuide}
                          className="text-[10px] h-7"
                        >
                          Regenerate
                        </Button>
                      </div>
                      <div className="text-xs leading-relaxed">
                        <FlipbookNotes frameless localized markdown={studyGuideMarkdown} title="Source Study Guide" />
                      </div>
                      <SelectionAssist buildPrompt={buildSelectionPrompt} className="mt-3" />
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: FLASHCARDS */}
              {studioTab === "flashcards" && (
                <div className="space-y-4">
                  {flashcardDeck.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <Layers className="h-8 w-8 text-slate-400 mx-auto" />
                      <h4 className="font-bold text-sm">Grounded Active Recall Cards</h4>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto">
                        Test conceptual understanding with flashcards extracted directly from your sources.
                      </p>
                      <Button
                        size="sm"
                        onClick={handleGenerateFlashcards}
                        isLoading={generatingCards}
                        className="text-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-1" /> Generate Flashcards
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center text-xs text-slate-500">
                        <span>
                          Card {currentCardIndex + 1} of {flashcardDeck.length}
                        </span>
                        <span>Click card to flip</span>
                      </div>

                      <FlipCard
                        flipped={isCardFlipped}
                        onFlip={() => setIsCardFlipped(!isCardFlipped)}
                        minHeightClass="min-h-[200px]"
                        front={<p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">{flashcardDeck[currentCardIndex].front}</p>}
                        back={<p className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-relaxed">{flashcardDeck[currentCardIndex].back}</p>}
                        frontPlainText={flashcardDeck[currentCardIndex].front}
                        backPlainText={flashcardDeck[currentCardIndex].back}
                      />

                      <div className="flex items-center justify-between gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={currentCardIndex === 0}
                          onClick={() => {
                            setCurrentCardIndex((i) => i - 1);
                            setIsCardFlipped(false);
                          }}
                          className="text-xs"
                        >
                          Previous
                        </Button>
                        <Button
                          size="sm"
                          disabled={currentCardIndex === flashcardDeck.length - 1}
                          onClick={() => {
                            setCurrentCardIndex((i) => i + 1);
                            setIsCardFlipped(false);
                          }}
                          className="text-xs"
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: PRACTICE QUIZ */}
              {studioTab === "quiz" && (
                <div className="space-y-4">
                  {quizQuestions.length === 0 ? (
                    <div className="text-center py-12 space-y-3">
                      <HelpCircle className="h-8 w-8 text-slate-400 mx-auto" />
                      <h4 className="font-bold text-sm">Grounded Knowledge Quiz</h4>
                      <p className="text-xs text-slate-500 max-w-xs mx-auto">
                        Challenge yourself with a 4-question conceptual quiz grounded in your source materials.
                      </p>
                      <Button
                        size="sm"
                        onClick={handleGenerateQuiz}
                        isLoading={generatingQuiz}
                        className="text-xs"
                      >
                        <Sparkles className="h-3.5 w-3.5 mr-1" /> Generate Quiz
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {quizQuestions.map((q, qIndex) => {
                        const selected = selectedQuizAnswers[qIndex];
                        const isAnswered = selected !== undefined;
                        const isCorrect = selected === q.correctIndex;

                        return (
                          <div
                            key={qIndex}
                            className={`p-3.5 rounded-xl border text-xs space-y-2.5 transition-all ${
                              isAnswered
                                ? isCorrect
                                  ? "border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20"
                                  : "border-rose-500/40 bg-rose-50/40 dark:bg-rose-950/20"
                                : "border-slate-200 dark:border-slate-800"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-bold text-slate-900 dark:text-slate-100">
                                {qIndex + 1}. {q.question}
                              </p>
                              <ReadAloud text={q.question} label="Read" showSpeed={false} />
                            </div>

                            <div className="space-y-1.5">
                              {q.options.map((opt, optIndex) => (
                                <button
                                  key={optIndex}
                                  onClick={() => {
                                    setSelectedQuizAnswers((prev) => ({ ...prev, [qIndex]: optIndex }));
                                    if (optIndex === q.correctIndex) fireCelebration({ reduceMotion: readPrefs().reduceMotion, intensity: "small" });
                                  }}
                                  className={`w-full text-left p-2 rounded-lg border text-[11px] transition-all flex items-center justify-between ${
                                    selected === optIndex
                                      ? optIndex === q.correctIndex
                                        ? "border-emerald-500 bg-emerald-100/60 dark:bg-emerald-900/40 font-bold"
                                        : "border-rose-500 bg-rose-100/60 dark:bg-rose-900/40 font-bold"
                                      : "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
                                  }`}
                                >
                                  <span>{opt}</span>
                                  {isAnswered && optIndex === q.correctIndex && (
                                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                  )}
                                </button>
                              ))}
                            </div>

                            {isAnswered && (
                              <p className="text-[10px] text-slate-500 pt-1 border-t border-slate-100 dark:border-slate-800">
                                <strong>Explanation:</strong> {q.explanation}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* ADD SOURCE MODAL */}
      {activeAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60  animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                  Add Source Document
                </h3>
              </div>
              <button
                onClick={() => setActiveAddModal(false)}
                className="h-8 w-8 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="grid grid-cols-2 gap-2 border-b border-slate-100 dark:border-slate-800 pb-2">
              <button
                onClick={() => setModalTab("paste")}
                className={`py-1.5 text-xs font-bold rounded-lg ${
                  modalTab === "paste" ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                Paste Text / Notes
              </button>
              <button
                onClick={() => setModalTab("upload")}
                className={`py-1.5 text-xs font-bold rounded-lg ${
                  modalTab === "upload" ? "bg-brand-600 text-white" : "text-slate-500 hover:bg-slate-100"
                }`}
              >
                Upload File (.pdf, .txt)
              </button>
            </div>

            {modalTab === "paste" ? (
              <div className="space-y-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Document Title
                  </label>
                  <Input
                    placeholder="e.g. Chapter 4: Resonance and Impedance"
                    value={pasteTitle}
                    onChange={(e) => setPasteTitle(e.target.value)}
                    className="text-xs"
                  >
                  </Input>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    Source Text
                  </label>
                  <textarea
                    rows={6}
                    placeholder="Paste full notes, papers, or course text..."
                    value={pasteContent}
                    onChange={(e) => setPasteContent(e.target.value)}
                    className="w-full text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 focus:outline-none focus:ring-1 focus:ring-brand-500 font-mono"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" size="sm" onClick={() => setActiveAddModal(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleAddPastedSource}>
                    Index & Add Source
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 py-4 text-center">
                <div className="border-2 border-dashed rounded-2xl border-slate-200 dark:border-slate-800 p-8 space-y-3">
                  <Upload className="h-8 w-8 text-brand-600 dark:text-brand-400 mx-auto" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      Upload a PDF, photo or text file
                    </p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Typed or scanned PDFs, photos of handwritten notes (.png, .jpg), .txt, .md
                    </p>
                  </div>
                  <input
                    type="file"
                    accept=".pdf,.docx,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,image/*"
                    onChange={handleFileUpload}
                    disabled={uploadingFile}
                    className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 cursor-pointer"
                  />
                </div>
                {uploadingFile && (
                  <p className="text-xs text-brand-600 font-semibold animate-pulse">
                    {readNote || "Reading your document…"}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* CITATION INSPECT POPOVER MODAL */}
      {activeCitationPopover && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60  animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-md w-full p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-bold text-xs text-brand-700 dark:text-brand-300">
                <Info className="h-4 w-4" />
                <span>Citation Verification: {activeCitationPopover.tag}</span>
              </div>
              <button
                onClick={() => setActiveCitationPopover(null)}
                className="h-6 w-6 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                Source Document
              </span>
              <p className="font-bold text-slate-900 dark:text-slate-100">
                {activeCitationPopover.sourceTitle}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                Verifiable Excerpt
              </span>
              <p className="text-xs text-slate-600 dark:text-slate-400 italic bg-brand-500/5 p-3 rounded-xl border border-brand-500/20 leading-relaxed font-mono">
                &ldquo;{activeCitationPopover.excerpt}&rdquo;
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <Button size="sm" onClick={() => setActiveCitationPopover(null)} className="text-xs">
                Close Verification
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW SOURCE MODAL */}
      {previewSource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60  animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-2xl w-full max-h-[80vh] flex flex-col p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  {previewSource.title}
                </h3>
                <span className="text-xs text-slate-400">
                  {previewSource.wordCount} words &bull; Added {previewSource.createdAt}
                </span>
              </div>
              <button
                onClick={() => setPreviewSource(null)}
                className="h-8 w-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 font-mono text-xs whitespace-pre-wrap leading-relaxed text-slate-700 dark:text-slate-300">
              {previewSource.content}
            </div>

            <div className="flex justify-end">
              <Button size="sm" onClick={() => setPreviewSource(null)}>
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
