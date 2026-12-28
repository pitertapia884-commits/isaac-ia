// Browser-side adapter for tboi.online. Reads verified telemetry and uses
// the port's own native keyboard injection path. It does not start playing
// automatically; the agent loop will be enabled after perception is validated.
import { readRunSnapshot } from "./telemetry.js";

const INPUT_SOURCE = "isaac-ai";
const ALLOWED_KEYS = new Set([
  "w", "a", "s", "d", "up", "down", "left", "right", "space", "q",
]);

export function createBrowserRuntime(win = window) {
  const pressed = new Set();
  let destroyed = false;
  let lastInputAt = 0;

  function read() {
    if (destroyed) throw new Error("ISAAC AI browser runtime is stopped");
    const guest = win.isaacGuest;
    if (!guest) return { ok: false, reason: "isaacGuest unavailable" };
    const snapshot = readRunSnapshot(guest);
    if (!snapshot) return { ok: false, reason: "game snapshot unavailable" };
    const player = snapshot.players[0] ?? null;
    return {
      ok: true,
      frame: snapshot.frame,
      paused: snapshot.pause !== 0,
      playerAlive: player ? !player.dead : false,
      playerCount: snapshot.players.length,
      characterType: player?.type ?? null,
      bombs: player?.bombs ?? null,
      activeItems: player?.actives ?? [],
      collectibleTotal: player?.collectibles ?? null,
      snapshot,
    };
  }


  function findGameCanvas() {
    const canvases = [...(win.document?.querySelectorAll?.("canvas") ?? [])];
    return canvases
      .filter((canvas) => Number(canvas.width) > 0 && Number(canvas.height) > 0)
      .sort((a, b) => (b.width * b.height) - (a.width * a.height))[0] ?? null;
  }

  // Captures the largest rendered canvas. The PNG can later be sent to a
  // vision worker; this function does not pretend to classify game objects.
  function captureFrame() {
    if (destroyed) throw new Error("ISAAC AI browser runtime is stopped");
    const canvas = findGameCanvas();
    if (!canvas) return { ok: false, reason: "game canvas unavailable" };
    try {
      const rect = canvas.getBoundingClientRect?.();
      const dataUrl = canvas.toDataURL("image/png");
      if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/png")) {
        return { ok: false, reason: "canvas did not return a PNG image" };
      }
      const state = read();
      return {
        ok: true,
        frame: state.ok ? state.frame : null,
        width: canvas.width,
        height: canvas.height,
        display: rect ? {
          x: rect.x,
          y: rect.y,
          width: rect.width,
          height: rect.height,
        } : null,
        dataUrl,
      };
    } catch (error) {
      return {
        ok: false,
        reason: error?.name === "SecurityError"
          ? "canvas is not origin-clean; browser blocked pixel capture"
          : "canvas capture failed: " + String(error?.message ?? error),
      };
    }
  }


  function downloadFrame() {
    const frame = captureFrame();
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
    releaseAll();
    win.removeEventListener?.("blur", onBlur);
    win.document?.removeEventListener?.("visibilitychange", onVisibility);
    destroyed = true;
  }

  const onBlur = () => releaseAll();
  const onVisibility = () => { if (win.document?.hidden) releaseAll(); };
  win.addEventListener?.("blur", onBlur);
  win.document?.addEventListener?.("visibilitychange", onVisibility);

  return {
    read,
    captureFrame,
    downloadFrame,
    press,
    release,
    releaseAll,
    tap,
    stop,
    status: () => ({
      active: !destroyed,
      pressed: [...pressed],
      lastInputAt,
      injectionAvailable: typeof win.isaacInjectKey === "function",
      guestAvailable: !!win.isaacGuest,
    }),
  };
}

export function installBrowserRuntime(win = window) {
  if (win.isaacAI?.stop) win.isaacAI.stop();
  const runtime = createBrowserRuntime(win);
  win.isaacAI = runtime;
  return runtime.status();
}
