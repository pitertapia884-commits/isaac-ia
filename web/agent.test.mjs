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

test("agent probes the configured cardinal exit when the room is clear", () => {
  const decision = planAgentAction(state({ roomClear: true }), { goal: "beast" }, {}, { exitIndex: 1 });
  assert.equal(decision.kind, "explore");
  assert.deepEqual(decision.keys, ["d"]);
  assert.equal(decision.exitDirection, "right");
});


test("agent rotates its exit direction after entering a new room", async () => {
  let position = { x: 480, y: 270 };
  const runtime = {
    read() {
      return {
        ok: true,
        frame: 100,
        paused: false,
        playerAlive: true,
        snapshot: {
          entities: [{ type: 1, screenPosition: position }],
          entityReadStatus: "available",
          players: [{ damageCooldown: 0, actives: [] }],
        },
      };
    },
    observeVisual: async () => ({ ok: false, reason: "not needed" }),
    press() {},
    releaseAll() {},
  };
  const win = {
    document: { hidden: false },
    setTimeout() { return 1; },
    clearTimeout() {},
    localStorage: { getItem() { return null; }, setItem() {} },
  };
  const controller = createAgentController(runtime, win);

  const first = await controller.step();
  assert.equal(first.decision.exitDirection, "up");

  position = { x: 480, y: 40 };
  await controller.step();

  position = { x: 480, y: 270 };
  const enteredRoom = await controller.step();
  assert.equal(enteredRoom.decision.kind, "explore");
  assert.equal(enteredRoom.decision.exitDirection, "right");
  assert.equal(controller.status().exitDirection, "right");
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
