// Browser-side adapter for tboi.online. Reads verified telemetry and uses
// the port's own native keyboard injection path. It does not start playing
// automatically; the agent loop will be enabled after perception is validated.
import { readRunSnapshot } from "./telemetry.js";
import { analyzeImageData } from "./vision.mjs";
import { createAgentController } from "./agent.mjs";
import { createDemonstrationRecorder } from "./learning.mjs";

const INPUT_SOURCE = "isaac-ai";
const ALLOWED_KEYS = new Set([
  "w", "a", "s", "d", "up", "down", "left", "right", "space", "q",
]);

export function createBrowserRuntime(win = window) {
  const pressed = new Set();
  let destroyed = false;
  let lastInputAt = 0;
  const agents = new Set();
  const demonstrationRecorder = createDemonstrationRecorder({ read }, win);

  function read() {
    if (destroyed) throw new Error("ISAAC AI browser runtime is stopped");
    const guest = win.isaacGuest;
    if (!guest) return { ok: false, reason: "isaacGuest unavailable" };
    const snapshot = readRunSnapshot(guest);
    if (!snapshot) return { ok: false, reason: "game snapshot unavailable" };
    const player = snapshot.players[0] ?? null;
    const canvas = findGameCanvas();
    return {
      ok: true,
      frame: snapshot.frame,
      viewport: canvas ? { width: Number(canvas.width), height: Number(canvas.height) } : null,
      paused: snapshot.pause !== 0,
      playerAlive: player ? !player.dead : false,
      playerCount: snapshot.players.length,
      characterType: player?.type ?? null,
      bombs: player?.bombs ?? null,
      activeItems: player?.actives ?? [],
      collectibleTotal: player?.collectibles ?? null,
      entities: snapshot.entities ?? [],
      entityReadStatus: snapshot.entityReadStatus ?? "unavailable",
      snapshot,
    };
  }


  function findGameCanvas() {
    const canvases = [...(win.document?.querySelectorAll?.("canvas") ?? [])];
    return canvases
      .filter((canvas) => Number(canvas.width) > 0 && Number(canvas.height) > 0)
      .sort((a, b) => (b.width * b.height) - (a.width * a.height))[0] ?? null;
  }

  // Read the composited canvas output through captureStream. Direct toDataURL()
  // can be black for WebGL canvases whose drawing buffer is not preserved.
  async function captureFrame() {
    if (destroyed) throw new Error("ISAAC AI browser runtime is stopped");
    const source = findGameCanvas();
    if (!source) return { ok: false, reason: "game canvas unavailable" };
    if (typeof source.captureStream !== "function") {
      return { ok: false, reason: "canvas.captureStream is unavailable in this browser" };
    }

    let stream;
    let video;
    try {
      stream = source.captureStream(30);
      video = win.document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      if (video.readyState < 2) {
        await Promise.race([
          new Promise((resolve) => video.addEventListener("loadeddata", resolve, { once: true })),
          new Promise((_, reject) => win.setTimeout(
            () => reject(new Error("timed out waiting for a captured video frame")), 2000,
          )),
        ]);
      }
      await new Promise((resolve) => {
        if (typeof win.requestAnimationFrame === "function") {
          win.requestAnimationFrame(() => win.requestAnimationFrame(resolve));
        } else {
          win.setTimeout(resolve, 100);
        }
      });

      const output = win.document.createElement("canvas");
      output.width = source.width;
      output.height = source.height;
      const context = output.getContext("2d", { willReadFrequently: true });
      if (!context) return { ok: false, reason: "2D canvas context unavailable for frame conversion" };
      context.drawImage(video, 0, 0, output.width, output.height);
      const pixels = context.getImageData(0, 0, output.width, output.height).data;
      let visiblePixelFound = false;
      for (let i = 0; i < pixels.length; i += 64) {
        if (pixels[i] > 8 || pixels[i + 1] > 8 || pixels[i + 2] > 8) {
          visiblePixelFound = true;
          break;
        }
      }
      if (!visiblePixelFound) {
        return { ok: false, reason: "captured frame is black; no visible game pixels detected" };
      }

      const rect = source.getBoundingClientRect?.();
      const state = read();
      return {
        ok: true,
        frame: state.ok ? state.frame : null,
        width: output.width,
        height: output.height,
        display: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null,
        dataUrl: output.toDataURL("image/png"),
        captureMethod: "canvas-capture-stream",
      };
    } catch (error) {
      return {
        ok: false,
        reason: "stream capture failed: " + String(error?.message ?? error),
      };
    } finally {
      if (video) {
        video.pause?.();
        video.srcObject = null;
      }
      for (const track of stream?.getTracks?.() ?? []) track.stop();
    }
  }

  async function observeVisual(options = {}) {
    const { includeImage = false, ...analysisOptions } = options;
    const frame = await captureFrame();
    if (!frame.ok) return frame;
    let image;
    try {
      image = win.document.createElement("img");
      image.src = frame.dataUrl;
      if (typeof image.decode === "function") await image.decode();
      else await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error("captured image could not be decoded"));
      });
      const canvas = win.document.createElement("canvas");
      canvas.width = frame.width;
      canvas.height = frame.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return { ok: false, reason: "2D context unavailable for visual analysis" };
      context.drawImage(image, 0, 0, frame.width, frame.height);
      const imageData = context.getImageData(0, 0, frame.width, frame.height);
      return {
        ok: true,
        frame: frame.frame,
        width: frame.width,
        height: frame.height,
        captureMethod: frame.captureMethod,
        ...(includeImage ? { imageDataUrl: frame.dataUrl } : {}),
        perception: analyzeImageData(imageData, analysisOptions),
      };
    } catch (error) {
      return {
        ok: false,
        reason: "visual analysis failed: " + String(error?.message ?? error),
      };
    }
  }

  async function captureTrainingSample() {
    const observed = await observeVisual({ includeImage: true });
    if (!observed.ok) return observed;
    return {
      schemaVersion: 1,
      capturedAt: new Date().toISOString(),
      frame: observed.frame,
      image: {
        mimeType: "image/png",
        dataUrl: observed.imageDataUrl,
      },
      extractor: {
        name: "isaac-ia-visual-features",
        version: observed.perception.version,
      },
      perception: observed.perception,
      annotations: [],
      allowedLabels: [
        "player", "enemy", "projectile", "door", "pickup", "obstacle", "other",
      ],
      annotationStatus: "unlabeled",
    };
  }

  function downloadTrainingSample() {
    return captureTrainingSample().then((sample) => {
      if (!sample.schemaVersion) return sample;
      const link = win.document.createElement("a");
      link.href = "data:application/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify(sample));
      link.download = "isaac-training-sample-" + (sample.frame ?? Date.now()) + ".json";
      link.click();
      return {
        ok: true,
        frame: sample.frame,
        downloaded: true,
        annotationStatus: sample.annotationStatus,
      };
    });
  }

  async function downloadFrame() {
    const frame = await captureFrame();
    if (!frame.ok) return frame;
    if (typeof win.document?.createElement !== "function") {
      return { ok: false, reason: "download link API unavailable" };
    }
    const link = win.document.createElement("a");
    link.href = frame.dataUrl;
    link.download = "isaac-frame-" + (frame.frame ?? Date.now()) + ".png";
    link.click();
    return {
      ok: true,
      frame: frame.frame,
      width: frame.width,
      height: frame.height,
      downloaded: true,
      captureMethod: frame.captureMethod,
    };
  }

  function assertCanInput() {
    if (destroyed) throw new Error("ISAAC AI browser runtime is stopped");
    if (typeof win.isaacInjectKey !== "function") {
      throw new Error("The port keyboard injection API is unavailable");
    }
    if (win.document?.hidden) throw new Error("Browser tab is hidden; input blocked");
    const state = read();
    if (!state.ok) throw new Error(state.reason);
    if (state.paused) throw new Error("Game is paused; input blocked");
    if (!state.playerAlive) throw new Error("No living player detected; input blocked");
    return state;
  }

  function press(key) {
    const normalized = String(key).toLowerCase();
    if (!ALLOWED_KEYS.has(normalized)) throw new Error("Unsupported game key: " + normalized);
    assertCanInput();
    if (pressed.has(normalized)) return false;
    win.isaacInjectKey(normalized, true, INPUT_SOURCE);
    pressed.add(normalized);
    lastInputAt = Date.now();
    return true;
  }

  function release(key) {
    const normalized = String(key).toLowerCase();
    if (!pressed.has(normalized)) return false;
    win.isaacInjectKey(normalized, false, INPUT_SOURCE);
    pressed.delete(normalized);
    return true;
  }

  function releaseAll() {
    for (const key of [...pressed]) release(key);
  }

  async function tap(key, durationMs = 120) {
    const duration = Math.max(60, Math.min(350, Number(durationMs) || 120));
    press(key);
    try {
      await new Promise((resolve) => win.setTimeout(resolve, duration));
    } finally {
      release(key);
    }
    return { key: String(key).toLowerCase(), durationMs: duration, released: !pressed.has(String(key).toLowerCase()) };
  }

  function stop() {
    if (destroyed) return;
    for (const agent of agents) agent.stop();
    agents.clear();
    demonstrationRecorder.stop();
    releaseAll();
    win.removeEventListener?.("blur", onBlur);
    win.document?.removeEventListener?.("visibilitychange", onVisibility);
    destroyed = true;
  }

  const onBlur = () => releaseAll();
  const onVisibility = () => { if (win.document?.hidden) releaseAll(); };
  win.addEventListener?.("blur", onBlur);
  win.document?.addEventListener?.("visibilitychange", onVisibility);

  const api = {
    read,
    captureFrame,
    observeVisual,
    captureTrainingSample,
    downloadTrainingSample,
    downloadFrame,
    press,
    release,
    releaseAll,
    tap,
    demonstrations: demonstrationRecorder,
    createAgent(options = {}) {
      if (destroyed) throw new Error("ISAAC AI browser runtime is stopped");
      const agent = createAgentController(api, win, options);
      agents.add(agent);
      return agent;
    },
    stop,
    status: () => ({
      active: !destroyed,
      pressed: [...pressed],
      lastInputAt,
      injectionAvailable: typeof win.isaacInjectKey === "function",
      guestAvailable: !!win.isaacGuest,
      agentCount: agents.size,
    }),
  };
  return api;
}

export function installBrowserRuntime(win = window) {
  if (win.isaacAI?.stop) win.isaacAI.stop();
  const runtime = createBrowserRuntime(win);
  win.isaacAI = runtime;
  return runtime.status();
}
