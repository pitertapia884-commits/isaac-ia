import assert from "node:assert/strict";
import test from "node:test";
import { planAgentAction } from "./agent.mjs";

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

test("agent refuses to invent movement without a player position", () => {
  const decision = planAgentAction(state({ playerPosition: null, roomClear: true }), { goal: "mom" });
  assert.equal(decision.kind, "observe");
  assert.deepEqual(decision.keys, []);
});

test("agent stops when the run is over or paused", () => {
  assert.equal(planAgentAction(state({ alive: false }), {}).kind, "stop");
  assert.equal(planAgentAction(state({ paused: true }), {}).kind, "wait");
});
