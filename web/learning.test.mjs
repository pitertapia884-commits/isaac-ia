import assert from "node:assert/strict";
import test from "node:test";
import { encodeMovementState, trainMovementPolicy, predictMovement, isValidMovementPolicy } from "./learning.mjs";

const makeState = (x, y, entities = [], roomClear = false) => ({
  playerPosition: { x, y }, entities, roomClear, paused: false,
});

test("movement encoder produces a stable finite feature vector", () => {
  const features = encodeMovementState(makeState(480, 270, [
    { type: 10, screenPosition: { x: 620, y: 270 } },
    { type: 9, screenPosition: { x: 480, y: 200 } },
  ]));
  assert.equal(features.length, 14);
  assert.ok(features.every(Number.isFinite));
  assert.equal(encodeMovementState({ playerPosition: null }), null);
});

test("behavior cloning learns distinct movement choices from demonstrations", () => {
  const right = encodeMovementState(makeState(480, 270, [
    { type: 10, screenPosition: { x: 650, y: 270 } },
  ]));
  const left = encodeMovementState(makeState(480, 270, [
    { type: 10, screenPosition: { x: 310, y: 270 } },
  ]));
  const down = encodeMovementState(makeState(480, 270, [
    { type: 10, screenPosition: { x: 480, y: 430 } },
  ]));
  const result = trainMovementPolicy([
    ...Array.from({ length: 12 }, () => ({ features: right, action: "d" })),
    ...Array.from({ length: 12 }, () => ({ features: left, action: "a" })),
    ...Array.from({ length: 12 }, () => ({ features: down, action: "s" })),
  ], { epochs: 160, learningRate: 0.12 });
  assert.equal(result.ok, true);
  assert.equal(isValidMovementPolicy(result.policy), true);
  assert.equal(predictMovement(result.policy, makeState(480, 270, [
    { type: 10, screenPosition: { x: 650, y: 270 } },
  ])).action, "d");
  assert.equal(predictMovement(result.policy, makeState(480, 270, [
    { type: 10, screenPosition: { x: 310, y: 270 } },
  ])).action, "a");
});

test("training rejects insufficient or malformed demonstrations", () => {
  assert.equal(trainMovementPolicy([]).ok, false);
  assert.equal(trainMovementPolicy([{ features: [1], action: "w" }]).ok, false);
  assert.equal(trainMovementPolicy([
    { features: Array(14).fill(0), action: "w" },
    { features: Array(14).fill(1), action: "w" },
  ]).ok, false);
});

test("invalid policy is never used for inference", () => {
  assert.equal(isValidMovementPolicy({}), false);
  assert.equal(predictMovement(null, makeState(480, 270)), null);
});
