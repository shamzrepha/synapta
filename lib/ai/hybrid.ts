/**
 * Firebase AI Logic hybrid inference (browser only).
 *
 * Runs on the student's device (Gemini Nano via Chrome's Prompt API) when it is
 * available and falls back to the cloud Gemini model otherwise. The cloud model
 * is the Firebase AI Logic default; nothing here names a model.
 *
 * Server-side AI for the rest of the app still goes through lib/ai/router.ts.
 */
import type { FirebaseApp } from "firebase/app";
import type { GenerativeModel } from "firebase/ai";
import { clientApp } from "@/lib/firebase/client";
import { buildStudyPrompt, type StudyBuddyKind } from "@/lib/ai/hybrid-prompts";

export type HybridPreference = "auto" | "cloud" | "device";
export type HybridSource = "on_device" | "in_cloud";
export type DeviceStatus = "unsupported" | "unavailable" | "downloadable" | "downloading" | "available";

export interface HybridResult {
  text: string;
  source: HybridSource;
  ms: number;
}

const modelCache = new Map<HybridPreference, Promise<GenerativeModel>>();
let appCheckStarted = false;

async function ensureAppCheck(app: FirebaseApp): Promise<void> {
  if (appCheckStarted) return;
  appCheckStarted = true;
  const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
  if (!siteKey) return; // App Check enforcement must then be relaxed in the Firebase console.
  try {
    const { initializeAppCheck, ReCaptchaV3Provider } = await import("firebase/app-check");
    initializeAppCheck(app, { provider: new ReCaptchaV3Provider(siteKey), isTokenAutoRefreshEnabled: true });
  } catch {
    /* already initialised, or blocked: the cloud call will report the real error */
  }
}

function getModel(pref: HybridPreference): Promise<GenerativeModel> {
  const hit = modelCache.get(pref);
  if (hit) return hit;
  const made = (async () => {
    const app = clientApp();
    await ensureAppCheck(app);
    const { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } = await import("firebase/ai");
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    const mode =
      pref === "cloud" ? InferenceMode.ONLY_IN_CLOUD : pref === "device" ? InferenceMode.ONLY_ON_DEVICE : InferenceMode.PREFER_ON_DEVICE;
    return getGenerativeModel(ai, { mode });
  })();
  modelCache.set(pref, made);
  made.catch(() => modelCache.delete(pref));
  return made;
}

interface PromptApi {
  availability: () => Promise<string>;
}

/** What Chrome says about the built-in model on this device. */
export async function getDeviceStatus(): Promise<DeviceStatus> {
  if (typeof window === "undefined") return "unsupported";
  const api = (globalThis as unknown as { LanguageModel?: PromptApi }).LanguageModel;
  if (!api) return "unsupported";
  try {
    const s = await api.availability();
    return s === "available" || s === "downloadable" || s === "downloading" ? s : "unavailable";
  } catch {
    return "unavailable";
  }
}

/**
 * Downloads Gemini Nano if needed. Chrome requires this to run from a user gesture
 * (a click), so call it straight from an onClick handler.
 */
export async function prepareOnDevice(onProgress?: (fraction: number) => void): Promise<void> {
  const model = await getModel("auto");
  await model.initializeDeviceModel(onProgress);
}

export async function runStudyBuddy(kind: StudyBuddyKind, notes: string, pref: HybridPreference): Promise<HybridResult> {
  const model = await getModel(pref);
  const started = performance.now();
  const res = await model.generateContent(buildStudyPrompt(kind, notes));
  const text = res.response.text().trim();
  if (!text) throw new Error("The model returned an empty answer.");
  return {
    text,
    source: res.response.inferenceSource === "on_device" ? "on_device" : "in_cloud",
    ms: Math.round(performance.now() - started),
  };
}
