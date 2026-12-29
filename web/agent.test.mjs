import assert from "node:assert/strict";
import test from "node:test";
import { createAgentController, planAgentAction } from "./agent.mjs";

const player = { x: 480, y: 270 };
const entity = (type, x, y) => ({
  type,
  screenPosition: { x, y },
  position: { x, y },
  variant: 0,
  subtype: 0,
});

function state(overrides = {}) {
  return {
    alive: true,
    paused: false,
    playerPosition: player,
    entities: [],
    roomClear: false,
    entityReadStatus: "available",
    damageCooldown: 0,
    activeItem: null,
    frame: 100,
    ...overrides,
  };
}

test("agent prioritizes dodging a nearby projectile", () => {
  const decision = planAgentAction(state({
    entities: [entity(9, 480, 200), entity(10, 620, 270)],
  }), { character: "Isaac", goal: "mega_satan" });
  assert.equal(decision.kind, "dodge");
  assert.deepEqual(decision.keys, ["s"]);
});

test("agent attacks the nearest NPC and strafes using learned direction penalties", () => {
  const decision = planAgentAction(state({
    entities: [entity(10, 620, 270), entity(10, 700, 270)],
  }), { character: "Isaac", goal: "isaac" }, {
    directionPenalty: { w: 0, s: 4 },
  });
  assert.equal(decision.kind, "attack");
  assert.ok(decision.keys.includes("right"));
  assert.ok(decision.keys.includes("w"));
});

test("agent retreats while firing when an enemy is too close", () => {
  const decision = planAgentAction(state({
    entities: [entity(10, 510, 270)],
  }), { character: "Isaac", goal: "mom" });
  assert.equal(decision.kind, "attack");
  assert.deepEqual(decision.keys, ["a", "right"]);
});

test("agent approaches a pickup only after the room has no NPC enemies", () => {
  const decision = planAgentAction(state({
    roomClear: true,
    entities: [entity(5, 560, 270)],
  }), { character: "Isaac", goal: "mom" });
  assert.equal(decision.kind, "collect");
  assert.deepEqual(decision.keys, ["d"]);
});

test("agent explores toward a room exit without requiring a trained model", () => {
  const decision = planAgentAction(state({ roomClear: true }), { goal: "beast" });
  assert.equal(decision.kind, "explore");
  assert.equal(decision.keys.length, 1);
  assert.ok(["w", "a", "s", "d"].includes(decision.keys[0]));
  assert.ok(["up", "right", "down", "left"].includes(decision.exitDirection));
  assert.ok(decision.target);
});

test("agent deprioritizes an exit after repeated observations show no movement", () => {
  const memory = { currentExit: "up", blockedExits: { up: 2 } };
  const decision = planAgentAction(state({ roomClear: true }), { goal: "beast" }, memory);
  assert.notEqual(decision.exitDirection, "up");
  assert.equal(decision.kind, "explore");
});

test("agent clears stale blocked-exit penalties after a large room-transition displacement", async () => {
  let x = 320;
  let frame = 100;
  const runtime = {
    read() {
      return {
        ok: true, frame, paused: false, playerAlive: true,
        viewport: { width: 640, height: 360 },
        snapshot: {
          entities: [entity(1, x, 180)],
          entityReadStatus: "available",
          players: [{ damageCooldown: 0, actives: [] }],
        },
      };
    },
    observeVisual: async () => ({ ok: false }),
    press() {},
    releaseAll() {},
  };
  const storage = new Map();
  const win = {
    document: { hidden: false },
    setTimeout(callback) { callback(); return 1; },
    clearTimeout() {},
    localStorage: {
      getItem(key) { return storage.get(key) ?? null; },
      setItem(key, value) { storage.set(key, value); },
    },
  };
  const controller = createAgentController(runtime, win);
  const first = await controller.step();
  assert.equal(first.decision.kind, "explore");
  x = 600;
  frame += 12;
  const second = await controller.step();
  assert.equal(second.decision.kind, "explore");
  const saved = JSON.parse(storage.get("isaac-ai-agent-memory-v1"));
  assert.deepEqual(saved.blockedExits, {});
  assert.equal(saved.currentExit, second.decision.exitDirection);
  controller.stop();
});


test("agent refuses to invent movement without a player position", () => {
  const decision = planAgentAction(state({ playerPosition: null, roomClear: true }), { goal: "mom" });
  assert.equal(decision.kind, "observe");
  assert.deepEqual(decision.keys, []);
});

test("agent stops when the run is over or paused", () => {
  assert.equal(planAgentAction(state({ alive: false }), {}).kind, "stop");
  assert.equal(planAgentAction(state({ paused: true }), {}).kind, "wait");
});

test("agent trains and persists a behavior-cloned movement policy", () => {
  const runtime = { read() { return { ok: false }; }, press() {}, releaseAll() {} };
  const stored = new Map();
  const win = {
    document: { hidden: false },
    setTimeout() { return 1; },
    clearTimeout() {},
    localStorage: {
      getItem(key) { return stored.get(key) ?? null; },
      setItem(key, value) { stored.set(key, value); },
    },
  };
  const controller = createAgentController(runtime, win);
  assert.equal(controller.status().policy.trained, false);
  const featuresRight = [1, 0.5, 0.5, 0.3, 0, 0.3, 0, 0, 1, 0, 0, 1, 1, 0];
  const featuresLeft = [1, 0.5, 0.5, -0.3, 0, 0.3, 0, 0, 1, 0, 0, 1, 1, 0];
  const demonstrations = {
    samples: [
      ...Array.from({ length: 8 }, () => ({ features: featuresRight, action: "d" })),
      ...Array.from({ length: 8 }, () => ({ features: featuresLeft, action: "a" })),
    ],
  };
  const trained = controller.train(demonstrations, { epochs: 100 });
  assert.equal(trained.ok, true);
  assert.equal(controller.status().policy.trained, true);
  assert.ok(stored.has("isaac-ai-movement-policy-v1"));
  controller.stop();
});

test("closed-loop controller executes bounded actions and records observed damage", async () => {
  const calls = [];
  let frame = 100;
  let damageCooldown = 0;
  const entities = [
    { type: 1, screenPosition: { x: 480, y: 270 } },
    { type: 10, screenPosition: { x: 620, y: 270 } },
  ];
  const runtime = {
    read() {
      return {
        ok: true,
        frame,
        paused: false,
        playerAlive: true,
        snapshot: {
          entities,
          entityReadStatus: "available",
          players: [{ damageCooldown, actives: [] }],
        },
      };
    },
    observeVisual: async () => ({ ok: false, reason: "not needed" }),
    press(key) { calls.push(["press", key]); },
    releaseAll() { calls.push(["releaseAll"]); },
  };
  const memoryValues = new Map();
  const win = {
    document: { hidden: false },
    setTimeout(callback) { callback(); return 1; },
    clearTimeout() {},
    localStorage: {
      getItem(key) { return memoryValues.get(key) ?? null; },
      setItem(key, value) { memoryValues.set(key, value); },
    },
  };
  const controller = createAgentController(runtime, win, { intervalMs: 300 });
  const first = await controller.step();
  assert.equal(first.ok, true);
  assert.equal(first.decision.kind, "attack");
  assert.ok(calls.some((call) => call[0] === "press" && call[1] === "right"));
  assert.ok(calls.some((call) => call[0] === "releaseAll"));

  frame += 12;
  damageCooldown = 10;
  const second = await controller.step();
  assert.equal(second.ok, true);
  assert.equal(controller.status().memory.damageEvents, 1);
  assert.ok(Object.values(controller.status().memory.directionPenalty).some((value) => value > 0));
  controller.stop();
});
