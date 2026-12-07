import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const generateContent = vi.fn();
vi.mock("@/lib/firebase/client", () => ({ clientApp: () => ({}) }));
vi.mock("firebase/ai", () => ({
  getAI: () => ({}),
  GoogleAIBackend: class {},
  InferenceMode: { PREFER_ON_DEVICE: "p", ONLY_ON_DEVICE: "d", ONLY_IN_CLOUD: "c" },
  getGenerativeModel: () => ({ generateContent, initializeDeviceModel: vi.fn() }),
}));
vi.mock("firebase/app-check", () => ({ initializeAppCheck: vi.fn(), ReCaptchaV3Provider: class {} }));

import { getDeviceStatus, hybridErrorMessage, runHybrid } from "@/lib/ai/hybrid";

const reply = (text: string, inferenceSource?: string) => ({ response: { text: () => text, inferenceSource } });

describe("runHybrid", () => {
  beforeEach(() => generateContent.mockReset());

  it("reports on_device only when the SDK says so", async () => {
    generateContent.mockResolvedValueOnce(reply(" hi ", "on_device"));
    expect(await runHybrid("x")).toMatchObject({ text: "hi", source: "on_device" });
  });

  it("reports in_cloud for the cloud source or an unknown one", async () => {
    generateContent.mockResolvedValueOnce(reply("a", "in_cloud"));
    generateContent.mockResolvedValueOnce(reply("b", undefined));
    expect((await runHybrid("x")).source).toBe("in_cloud");
    expect((await runHybrid("x")).source).toBe("in_cloud");
  });

  it("rejects empty answers", async () => {
    generateContent.mockResolvedValueOnce(reply("   ", "on_device"));
    await expect(runHybrid("x")).rejects.toThrow();
  });
});

describe("getDeviceStatus", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is unsupported without the Prompt API", async () => {
    vi.stubGlobal("window", {});
    vi.stubGlobal("LanguageModel", undefined);
    expect(await getDeviceStatus()).toBe("unsupported");
  });

  it("maps availability values and treats unknown ones as unavailable", async () => {
    vi.stubGlobal("window", {});
    for (const [raw, want] of [["available", "available"], ["downloadable", "downloadable"], ["downloading", "downloading"], ["unavailable", "unavailable"], ["weird", "unavailable"]]) {
      vi.stubGlobal("LanguageModel", { availability: async () => raw });
      expect(await getDeviceStatus()).toBe(want);
    }
  });

  it("falls back to a bare call when options are rejected, and survives throws", async () => {
    vi.stubGlobal("window", {});
    const availability = vi.fn().mockRejectedValueOnce(new TypeError("bad")).mockResolvedValueOnce("available");
    vi.stubGlobal("LanguageModel", { availability });
    expect(await getDeviceStatus()).toBe("available");
    vi.stubGlobal("LanguageModel", { availability: async () => { throw new Error("x"); } });
    expect(await getDeviceStatus()).toBe("unavailable");
  });
});

describe("hybridErrorMessage", () => {
  it("is friendly and never leaks a stack", () => {
    expect(hybridErrorMessage(new Error("AppCheck token invalid"))).toMatch(/App Check/);
    expect(hybridErrorMessage(new Error("Failed to fetch"))).toMatch(/offline/);
    expect(hybridErrorMessage(new Error("boom"))).toBe("Couldn't get an answer. Try again in a moment.");
    expect(hybridErrorMessage(new Error("boom"), "device")).toMatch(/On-device/);
  });
});
