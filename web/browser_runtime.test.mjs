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


test("browser runtime captures the largest game canvas as a PNG frame", () => {
  const { win } = makeWindow();
  const small = {
    width: 320, height: 180,
    getBoundingClientRect() { return { x: 0, y: 0, width: 320, height: 180 }; },
    toDataURL() { return "data:image/png;base64,c21hbGw="; },
  };
  const game = {
    width: 960, height: 540,
    getBoundingClientRect() { return { x: 10, y: 20, width: 960, height: 540 }; },
    toDataURL(type) {
      assert.equal(type, "image/png");
      return "data:image/png;base64,Z2FtZQ==";
    },
  };
  win.document.querySelectorAll = () => [small, game];
  const runtime = createBrowserRuntime(win);
  const frame = runtime.captureFrame();
  assert.equal(frame.ok, true);
  assert.equal(frame.frame, 321);
  assert.equal(frame.width, 960);
  assert.equal(frame.height, 540);
  assert.equal(frame.dataUrl, "data:image/png;base64,Z2FtZQ==");
  assert.deepEqual(frame.display, { x: 10, y: 20, width: 960, height: 540 });
  runtime.stop();
});

test("browser runtime reports a blocked canvas capture without crashing", () => {
  const { win } = makeWindow();
  win.document.querySelectorAll = () => [{
    width: 480,
    height: 270,
    toDataURL() { const error = new Error("tainted"); error.name = "SecurityError"; throw error; },
  }];
  const runtime = createBrowserRuntime(win);
  assert.deepEqual(runtime.captureFrame(), {
    ok: false,
    reason: "canvas is not origin-clean; browser blocked pixel capture",
  });
  runtime.stop();
});

test("browser runtime can download a captured PNG frame", () => {
  const { win } = makeWindow();
  let clicked = false;
  let downloaded = "";
  win.document.querySelectorAll = () => [{
    width: 640,
    height: 360,
    toDataURL() { return "data:image/png;base64,ZmFrZQ=="; },
  }];
  win.document.createElement = (tag) => {
    assert.equal(tag, "a");
    return {
      href: "",
      set download(value) { downloaded = value; },
      click() { clicked = true; },
    };
  };
  const runtime = createBrowserRuntime(win);
  const result = runtime.downloadFrame();
  assert.deepEqual(result, {
    ok: true, frame: 321, width: 640, height: 360, downloaded: true,
  });
  assert.equal(clicked, true);
  assert.equal(downloaded, "isaac-frame-321.png");
  runtime.stop();
});
