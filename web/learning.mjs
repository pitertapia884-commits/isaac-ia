// Human demonstrations and a lightweight behavior-cloning policy.
// The model learns movement choices from observed game states, not a fixed route.
export const POLICY_VERSION = 1;
export const DEMONSTRATION_SCHEMA_VERSION = 2;
export const MOVEMENT_ACTIONS = Object.freeze(["w", "a", "s", "d", "none"]);
export const DEMONSTRATION_KEY = "isaac-ai-demonstrations-v2";
const LEGACY_DEMONSTRATION_KEY = "isaac-ai-demonstrations-v1";
const FEATURE_COUNT = 14;

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function nearestRelative(entities, type, player) {
  const candidates = (entities ?? [])
    .filter((entity) => entity.type === type && entity.screenPosition)
    .map((entity) => ({
      x: (entity.screenPosition.x - player.x) / 480,
      y: (entity.screenPosition.y - player.y) / 270,
      distance: distance(entity.screenPosition, player) / 600,
    }))
    .sort((a, b) => a.distance - b.distance);
  return candidates[0] ?? { x: 0, y: 0, distance: 1 };
}

export function encodeMovementState(state) {
  const player = state?.playerPosition;
  if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.y)) return null;
  const enemy = nearestRelative(state.entities, 10, player);
  const projectile = nearestRelative(state.entities, 9, player);
  const pickup = nearestRelative(state.entities, 5, player);
  return [
    1,
    player.x / 960,
    player.y / 540,
    enemy.x, enemy.y, Math.min(1, enemy.distance),
    projectile.x, projectile.y, Math.min(1, projectile.distance),
    pickup.x, pickup.y, Math.min(1, pickup.distance),
    state.roomClear ? 1 : 0,
    state.paused ? 1 : 0,
  ];
}

export function isValidMovementPolicy(policy) {
  return policy?.schemaVersion === POLICY_VERSION &&
    policy.featureCount === FEATURE_COUNT &&
    Array.isArray(policy.actions) &&
    policy.actions.length === MOVEMENT_ACTIONS.length &&
    policy.actions.every((action, index) => action === MOVEMENT_ACTIONS[index]) &&
    Array.isArray(policy.weights) &&
    policy.weights.length === MOVEMENT_ACTIONS.length &&
    policy.weights.every((row) => Array.isArray(row) && row.length === FEATURE_COUNT &&
      row.every(Number.isFinite));
}

export function predictMovement(policy, state) {
  if (!isValidMovementPolicy(policy)) return null;
  const features = encodeMovementState(state);
  if (!features) return null;
  const scores = policy.weights.map((weights) =>
    weights.reduce((sum, weight, index) => sum + weight * features[index], 0));
  let best = 0;
  for (let index = 1; index < scores.length; index += 1) {
    if (scores[index] > scores[best]) best = index;
  }
  return { action: policy.actions[best], scores, confidence: softmax(scores)[best] };
}

function softmax(scores) {
  const max = Math.max(...scores);
  const values = scores.map((score) => Math.exp(Math.max(-30, Math.min(30, score - max))));
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  return values.map((value) => value / total);
}

export function trainMovementPolicy(samples, options = {}) {
  const valid = (samples ?? []).filter((sample) =>
    Array.isArray(sample.features) && sample.features.length === FEATURE_COUNT &&
    sample.features.every(Number.isFinite) && MOVEMENT_ACTIONS.includes(sample.action));
  const classes = new Set(valid.map((sample) => sample.action));
  if (valid.length < 2 || classes.size < 2) {
    return { ok: false, reason: "At least two valid demonstrations from two different movement actions are required.", samples: valid.length, classes: classes.size };
  }
  const epochs = Math.max(1, Math.min(500, Number(options.epochs) || 80));
  const learningRate = Math.max(0.001, Math.min(1, Number(options.learningRate) || 0.08));
  const weights = MOVEMENT_ACTIONS.map(() => Array(FEATURE_COUNT).fill(0));
  let loss = 0;

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    loss = 0;
    for (const sample of valid) {
      const scores = weights.map((row) =>
        row.reduce((sum, weight, index) => sum + weight * sample.features[index], 0));
      const probabilities = softmax(scores);
      const target = MOVEMENT_ACTIONS.indexOf(sample.action);
      loss -= Math.log(Math.max(1e-9, probabilities[target]));
      for (let actionIndex = 0; actionIndex < weights.length; actionIndex += 1) {
        const error = (actionIndex === target ? 1 : 0) - probabilities[actionIndex];
        for (let featureIndex = 0; featureIndex < FEATURE_COUNT; featureIndex += 1) {
          weights[actionIndex][featureIndex] += learningRate * error * sample.features[featureIndex] / valid.length;
        }
      }
    }
    loss /= valid.length;
  }

  return {
    ok: true,
    policy: {
      schemaVersion: POLICY_VERSION,
      featureCount: FEATURE_COUNT,
      actions: [...MOVEMENT_ACTIONS],
      weights,
      trainedAt: new Date().toISOString(),
      training: { samples: valid.length, epochs, learningRate, finalLoss: loss },
    },
  };
}

export function createDemonstrationRecorder(runtime, win = window, options = {}) {
  const sampleIntervalMs = Math.max(80, Math.min(1000, Number(options.sampleIntervalMs) || 180));
  let active = false;
  let timer = null;
  const held = new Set();
  let samples = [];
  let activeSessionId = null;
  let sessionStartedAt = null;
  try {
    const saved = JSON.parse(win.localStorage?.getItem(DEMONSTRATION_KEY) ?? "null");
    if (saved?.schemaVersion === DEMONSTRATION_SCHEMA_VERSION && Array.isArray(saved.samples)) {
      samples = saved.samples.slice(-10000);
    } else {
      const legacy = JSON.parse(win.localStorage?.getItem(LEGACY_DEMONSTRATION_KEY) ?? "null");
      if (Array.isArray(legacy?.samples)) {
        samples = legacy.samples.slice(-10000).map((sample) => ({
          ...sample,
          schemaVersion: 1,
          sessionId: "legacy-unsegmented",
          sessionStartedAt: null,
        }));
        win.localStorage?.setItem(DEMONSTRATION_KEY, JSON.stringify({
          schemaVersion: DEMONSTRATION_SCHEMA_VERSION,
          migratedFrom: 1,
          samples,
        }));
      }
    }
  } catch { /* start with an empty demonstration set */ }
  // In this port WASD moves Isaac; arrow keys fire. No movement is a valid label.
  // Samples are grouped by recording session to prevent adjacent-frame leakage.

  function onKeyDown(event) {
    if (!event.isTrusted || event.repeat) return;
    const key = String(event.key).toLowerCase();
    if (MOVEMENT_ACTIONS.includes(key) && key !== "none") held.add(key);
  }
  function onKeyUp(event) {
    if (!event.isTrusted) return;
    const key = String(event.key).toLowerCase();
    if (MOVEMENT_ACTIONS.includes(key) && key !== "none") held.delete(key);
  }

  function sampleNow() {
    if (!active || held.size > 1) return null;
    const action = held.size === 0 ? "none" : [...held][0];
    const observation = runtime.read();
    if (!observation?.ok || observation.paused || !observation.playerAlive) return null;
    const playerEntity = observation.snapshot?.entities?.find((entity) =>
      entity.type === 1 && entity.screenPosition);
    if (!playerEntity) return null;
    const entities = observation.snapshot.entities ?? [];
    const roomClear = observation.snapshot.entityReadStatus === "available" &&
      !entities.some((entity) => entity.type === 10);
    const features = encodeMovementState({
      playerPosition: playerEntity.screenPosition,
      entities,
      roomClear,
      paused: observation.paused,
    });
    if (!features) return null;
    const record = {
      schemaVersion: DEMONSTRATION_SCHEMA_VERSION,
      sessionId: activeSessionId,
      sessionStartedAt,
      frame: observation.frame,
      capturedAt: new Date().toISOString(),
      characterType: observation.characterType ?? null,
      source: "human-demonstration",
      features,
      action,
    };
    samples.push(record);
    if (samples.length > 10000) samples.shift();
    try { win.localStorage?.setItem(DEMONSTRATION_KEY, JSON.stringify({ schemaVersion: DEMONSTRATION_SCHEMA_VERSION, samples })); } catch { /* storage can be disabled */ }
    return record;
  }

  function start() {
    if (active) return status();
    sessionStartedAt = new Date().toISOString();
    activeSessionId = win.crypto?.randomUUID?.() ??
      "session-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
    active = true;
    win.addEventListener?.("keydown", onKeyDown, true);
    win.addEventListener?.("keyup", onKeyUp, true);
    timer = win.setInterval(sampleNow, sampleIntervalMs);
    return status();
  }

  function stop() {
    if (!active) return status();
    active = false;
    if (timer !== null) win.clearInterval?.(timer);
    timer = null;
    held.clear();
    win.removeEventListener?.("keydown", onKeyDown, true);
    win.removeEventListener?.("keyup", onKeyUp, true);
    return status();
  }

  function status() {
    return { active, samples: samples.length, sampleIntervalMs, sessionId: activeSessionId };
  }

  function exportDataset() {
    return {
      schemaVersion: DEMONSTRATION_SCHEMA_VERSION,
      policyFeatureCount: FEATURE_COUNT,
      actions: [...MOVEMENT_ACTIONS],
      samples: samples.slice(),
    };
  }

  function download() {
    const dataset = exportDataset();
    const link = win.document.createElement("a");
    link.href = "data:application/json;charset=utf-8," + encodeURIComponent(JSON.stringify(dataset));
    link.download = "isaac-human-demonstrations.json";
    link.click();
    return { ok: true, samples: dataset.samples.length, downloaded: true };
  }

  return { start, stop, status, sampleNow, exportDataset, download };
}
