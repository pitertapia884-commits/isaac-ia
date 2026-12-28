import assert from "node:assert/strict";
import test from "node:test";
import { createBrowserRuntime } from "./browser_runtime.mjs";

function makeWindow() {
  const events = [];
  const listeners = new Map();
  const win = {
    document: {
      hidden: false,
      addEventListener(name, fn) { listeners.set("doc:" + name, fn); },
    },
    addEventListener(name, fn) { listeners.set(name, fn); },
    setTimeout,
    events,
    isaacGuest: {
      u8() { return 0; },
      u32(address) {
        if (address === 0x00c7169c) return 0x1000;
        if (address === 0x00c71678) return 0x2000;
        if (address === 0x2000 + 0x1baa8) return 0x3000;
        if (address === 0x2000 + 0x1baac) return 0x3004;
        if (address === 0x3000) return 0x4000;
        if (address === 0x2000 + 0x264f8) return 321;
        if (address === 0x4000 + 0x1364) return 2;
        return 0;
      },
    },
    isaacInjectKey(key, down, source) { events.push({ key, down, source }); },
  };
  return { win, listeners };
}

test("browser runtime reads the real-port telemetry shape", () => {
  const { win } = makeWindow();
  const runtime = createBrowserRuntime(win);
  const state = runtime.read();
  assert.equal(state.ok, true);
  assert.equal(state.frame, 321);
  assert.equal(state.playerCount, 1);
  assert.equal(state.bombs, 2);
  assert.equal(state.paused, false);
  runtime.stop();
});

test("input is sent through the port API and released after a tap", async () => {
  const { win } = makeWindow();
  const runtime = createBrowserRuntime(win);
  const result = await runtime.tap("d", 60);
  assert.equal(result.released, true);
  assert.deepEqual(win.events, [
    { key: "d", down: true, source: "isaac-ai" },
    { key: "d", down: false, source: "isaac-ai" },
  ]);
  runtime.stop();
});

test("input is blocked when the game is paused or the tab is hidden", () => {
  const { win } = makeWindow();
  const runtime = createBrowserRuntime(win);
  win.document.hidden = true;
  assert.throws(() => runtime.press("d"), /hidden/);
  win.document.hidden = false;
  win.isaacGuest.u32 = (address) => address === 0x00c7169c ? 0x1000
    : address === 0x00c71678 ? 0x2000
    : address === 0x2000 + 0x1baa8 ? 0x3000
    : address === 0x2000 + 0x1baac ? 0x3004
    : address === 0x3000 ? 0x4000
    : address === 0x2000 + 0x23a74 ? 1 : 0;
  assert.throws(() => runtime.press("d"), /paused/);
  runtime.stop();
});


test("browser runtime captures visible WebGL output through canvas.captureStream", async () => {
  const { win } = makeWindow();
  let stopped = false;
  const game = {
    width: 960, height: 540,
    captureStream(rate) {
      assert.equal(rate, 30);
      return { getTracks: () => [{ stop() { stopped = true; } }] };
    },
    getBoundingClientRect() { return { x: 10, y: 20, width: 960, height: 540 }; },
  };
  win.document.querySelectorAll = () => [game];
  win.document.createElement = (tag) => {
    if (tag === "video") return {
      muted: false, readyState: 2, srcObject: null,
      async play() {},
      pause() {},
    };
    if (tag === "canvas") return {
      width: 0, height: 0,
      getContext(type) {
        assert.equal(type, "2d");
        return {
          drawImage() {},
          getImageData() { return { data: new Uint8ClampedArray([20, 30, 40, 255, ...new Array(252).fill(0)]) }; },
        };
      },
      toDataURL() { return "data:image/png;base64,Z2FtZQ=="; },
    };
    throw new Error("unexpected element " + tag);
  };
  win.requestAnimationFrame = (fn) => fn();
  const runtime = createBrowserRuntime(win);
  const frame = await runtime.captureFrame();
  assert.equal(frame.ok, true);
  assert.equal(frame.frame, 321);
  assert.equal(frame.width, 960);
  assert.equal(frame.height, 540);
  assert.equal(frame.dataUrl, "data:image/png;base64,Z2FtZQ==");
  assert.equal(frame.captureMethod, "canvas-capture-stream");
  assert.deepEqual(frame.display, { x: 10, y: 20, width: 960, height: 540 });
  assert.equal(stopped, true);
  runtime.stop();
});

test("browser runtime rejects a black stream capture instead of downloading it", async () => {
  const { win } = makeWindow();
  win.document.querySelectorAll = () => [{
    width: 480, height: 270,
    captureStream() { return { getTracks: () => [{ stop() {} }] }; },
  }];
  win.document.createElement = (tag) => tag === "video"
    ? { readyState: 2, async play() {}, pause() {}, srcObject: null }
    : {
      width: 0, height: 0,
      getContext() { return {
        drawImage() {},
        getImageData() { return { data: new Uint8ClampedArray(256) }; },
      }; },
    };
  win.requestAnimationFrame = (fn) => fn();
  const runtime = createBrowserRuntime(win);
  assert.deepEqual(await runtime.captureFrame(), {
    ok: false,
    reason: "captured frame is black; no visible game pixels detected",
  });
  runtime.stop();
});

test("browser runtime exposes visual features from a captured frame", async () => {
  const { win } = makeWindow();
  win.document.querySelectorAll = () => [{
    width: 8, height: 8,
    captureStream() { return { getTracks: () => [{ stop() {} }] }; },
  }];
  win.document.createElement = (tag) => {
    if (tag === "video") return { readyState: 2, async play() {}, pause() {}, srcObject: null };
    if (tag === "img") return { src: "", async decode() {} };
    if (tag === "canvas") return {
      width: 0, height: 0,
      getContext() { return {
        drawImage() {},
        getImageData() {
          const data = new Uint8ClampedArray(8 * 8 * 4);
          for (let i = 0; i < data.length; i += 4) {
            data[i] = 40; data[i + 1] = 50; data[i + 2] = 60; data[i + 3] = 255;
          }
          return { width: 8, height: 8, data };
        },
      }; },
      toDataURL() { return "data:image/png;base64,ZmFrZQ=="; },
    };
    throw new Error("unexpected element " + tag);
  };
  win.requestAnimationFrame = (fn) => fn();
  const runtime = createBrowserRuntime(win);
  const result = await runtime.observeVisual();
  assert.equal(result.ok, true);
  assert.equal(result.frame, 321);
  assert.equal(result.perception.semanticStatus, "unclassified");
  assert.equal(result.perception.dimensions.width, 8);
  assert.equal(result.perception.grid.rgb.length, 32 * 18);
  runtime.stop();
});

test("browser runtime downloads a verified captured frame", async () => {
  const { win } = makeWindow();
  let clicked = false;
  let downloaded = "";
  win.document.querySelectorAll = () => [{
    width: 640, height: 360,
    captureStream() { return { getTracks: () => [{ stop() {} }] }; },
  }];
  win.document.createElement = (tag) => {
    if (tag === "video") return { readyState: 2, async play() {}, pause() {}, srcObject: null };
    if (tag === "canvas") return {
      width: 0, height: 0,
      getContext() { return {
        drawImage() {},
        getImageData() { return { data: new Uint8ClampedArray([20, 30, 40, 255]) }; },
      }; },
      toDataURL() { return "data:image/png;base64,ZmFrZQ=="; },
    };
    if (tag === "a") return {
      href: "",
      set download(value) { downloaded = value; },
      click() { clicked = true; },
    };
    throw new Error("unexpected element " + tag);
  };
  win.requestAnimationFrame = (fn) => fn();
  const runtime = createBrowserRuntime(win);
  const result = await runtime.downloadFrame();
  assert.deepEqual(result, {
    ok: true, frame: 321, width: 640, height: 360,
    downloaded: true, captureMethod: "canvas-capture-stream",
  });
  assert.equal(clicked, true);
  assert.equal(downloaded, "isaac-frame-321.png");
  runtime.stop();
});

test("browser runtime exports an image and feature record as one unlabeled training sample", async () => {
  const { win } = makeWindow();
  let clicked = false;
  let href = "";
  let filename = "";
  let captureCount = 0;
  win.document.querySelectorAll = () => [{
    width: 8, height: 8,
    captureStream() {
      captureCount += 1;
      return { getTracks: () => [{ stop() {} }] };
    },
  }];
  win.document.createElement = (tag) => {
    if (tag === "video") return { readyState: 2, async play() {}, pause() {}, srcObject: null };
    if (tag === "img") return { src: "", async decode() {} };
    if (tag === "canvas") return {
      width: 0, height: 0,
      getContext() { return {
        drawImage() {},
        getImageData() {
          const data = new Uint8ClampedArray(8 * 8 * 4);
          for (let i = 0; i < data.length; i += 4) {
            data[i] = 40; data[i + 1] = 50; data[i + 2] = 60; data[i + 3] = 255;
          }
          return { width: 8, height: 8, data };
        },
      }; },
      toDataURL() { return "data:image/png;base64,ZmFrZQ=="; },
    };
    if (tag === "a") return {
      set href(value) { href = value; },
      set download(value) { filename = value; },
      click() { clicked = true; },
    };
    throw new Error("unexpected element " + tag);
  };
  win.requestAnimationFrame = (fn) => fn();
  const runtime = createBrowserRuntime(win);
  const result = await runtime.downloadTrainingSample();
  assert.equal(result.ok, true);
  assert.equal(result.frame, 321);
  assert.equal(result.annotationStatus, "unlabeled");
  assert.equal(clicked, true);
  assert.equal(filename, "isaac-training-sample-321.json");
  assert.equal(captureCount, 1);
  const json = decodeURIComponent(href.split(",").slice(1).join(","));
  const sample = JSON.parse(json);
  assert.equal(sample.schemaVersion, 1);
  assert.equal(sample.image.dataUrl, "data:image/png;base64,ZmFrZQ==");
  assert.equal(sample.perception.semanticStatus, "unclassified");
  assert.deepEqual(sample.annotations, []);
  assert.ok(sample.allowedLabels.includes("player"));
  runtime.stop();
});

test("browser runtime creates and stops an agent controller", () => {
  const { win } = makeWindow();
  const runtime = createBrowserRuntime(win);
  const agent = runtime.createAgent({ intervalMs: 300 });
  assert.equal(agent.status().active, false);
  assert.equal(agent.status().status, "idle");
  assert.equal(runtime.status().agentCount, 1);
  const started = agent.start({ character: "???", goal: "mega_satan" });
  assert.equal(started.active, true);
  assert.equal(started.mission.character, "???");
  assert.equal(agent.start({ character: "Isaac", goal: "mom" }).mission.character, "???");
  agent.stop();
  assert.equal(agent.status().status, "stopped");
  runtime.stop();
  assert.equal(runtime.status().active, false);
});
