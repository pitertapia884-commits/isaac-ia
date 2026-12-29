import { predictMovement, trainMovementPolicy, isValidMovementPolicy } from "./learning.mjs";

// Closed-loop tactical controller for the live browser port.
// It uses entity telemetry and an untrained autonomous baseline with geometry-based room-exit navigation.
// A learned movement policy is optional; the agent can explore before one exists.
export const AGENT_VERSION = 3;

const ENTITY = Object.freeze({ PLAYER: 1, PROJECTILE: 9, NPC: 10, PICKUP: 5 });
const MOVE_KEYS = new Set(["w", "a", "s", "d"]);
const FIRE_KEYS = new Set(["up", "down", "left", "right"]);
const MEMORY_KEY = "isaac-ai-agent-memory-v1";

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function moveKey(dx, dy) {
  if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "a" : "d";
  return dy < 0 ? "w" : "s";
}

function fireKey(dx, dy) {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "left" : "right";
  return dy < 0 ? "up" : "down";
}

function nearest(items, player) {
  return items
    .filter((item) => item.position && Number.isFinite(item.position.x) && Number.isFinite(item.position.y))
    .map((item) => ({ ...item, distance: distance(item.position, player) }))
    .sort((a, b) => a.distance - b.distance)[0] ?? null;
}

function leastPenalized(keys, penalties) {
  return keys.slice().sort((a, b) => (penalties[a] ?? 0) - (penalties[b] ?? 0))[0];
}

const ROOM_EXITS = [
  { direction: "up", key: "w", target: (width, height, inset) => ({ x: width / 2, y: inset }) },
  { direction: "right", key: "d", target: (width, height, inset) => ({ x: width - inset, y: height / 2 }) },
  { direction: "down", key: "s", target: (width, height, inset) => ({ x: width / 2, y: height - inset }) },
  { direction: "left", key: "a", target: (width, height, inset) => ({ x: inset, y: height / 2 }) },
];

function chooseRoomExit(state, memory, player) {
  const width = Math.max(240, Number(state.viewport?.width) || 640);
  const height = Math.max(160, Number(state.viewport?.height) || 360);
  const inset = Math.max(18, Math.min(width, height) * 0.065);
  const blocked = memory.blockedExits ?? (memory.blockedExits = {});
  const allBlocked = ROOM_EXITS.every((exit) => (blocked[exit.direction] ?? 0) >= 2);
  if (allBlocked) {
    memory.blockedExits = {};
    memory.explorationNoProgress = {};
    memory.currentExit = null;
  }

  let selected = ROOM_EXITS.find((exit) =>
    exit.direction === memory.currentExit && (memory.blockedExits?.[exit.direction] ?? 0) < 2
  );
  if (!selected) {
    const rotation = Math.abs(Math.trunc(
      (Number(state.frame) || 0) + player.x * 11 + player.y * 7
    )) % ROOM_EXITS.length;
    selected = ROOM_EXITS
      .map((exit, index) => {
        const target = exit.target(width, height, inset);
        const travel = distance(target, player);
        const penalty = (memory.blockedExits?.[exit.direction] ?? 0) * Math.max(width, height) * 1.5;
        const tieBreak = ((index - rotation + ROOM_EXITS.length) % ROOM_EXITS.length) * 0.01;
        return { exit, target, score: travel + penalty + tieBreak };
      })
      .sort((left, right) => left.score - right.score)[0].exit;
    memory.currentExit = selected.direction;
  }
  return {
    ...selected,
    target: selected.target(width, height, inset),
    width,
    height,
  };
}

export function planAgentAction(state, mission, memory = {}, navigation = {}, policy = null) {
  const player = state?.playerPosition;
  if (!state?.alive) return { kind: "stop", keys: [], durationMs: 0, reason: "Player is not alive." };
  if (state.paused) return { kind: "wait", keys: [], durationMs: 0, reason: "Game is paused." };
  if (!player || !Number.isFinite(player.x) || !Number.isFinite(player.y)) {
    return { kind: "observe", keys: [], durationMs: 0, reason: "Player position is not reliable yet." };
  }

  const projectiles = (state.entities ?? []).filter((entity) => entity.type === ENTITY.PROJECTILE && entity.screenPosition);
  const enemies = (state.entities ?? []).filter((entity) => entity.type === ENTITY.NPC && entity.screenPosition);
  const pickups = (state.entities ?? []).filter((entity) => entity.type === ENTITY.PICKUP && entity.screenPosition);
  const projectile = nearest(projectiles.map((entity) => ({ position: entity.screenPosition, entity })), player);

  // Dodge first. A nearby projectile always outranks attacking or collecting.
  if (projectile && projectile.distance < 175) {
    const dx = player.x - projectile.position.x;
    const dy = player.y - projectile.position.y;
    let key;
    if (Math.abs(dx) > Math.abs(dy)) key = dx < 0 ? "a" : "d";
    else key = dy < 0 ? "w" : "s";
    return {
      kind: "dodge",
      keys: [key],
      durationMs: 190,
      reason: "Evade the nearest projectile before continuing the attack.",
      target: projectile.position,
    };
  }

  const enemy = nearest(enemies.map((entity) => ({ position: entity.screenPosition, entity })), player);
  if (enemy) {
    const dx = enemy.position.x - player.x;
    const dy = enemy.position.y - player.y;
    const shoot = fireKey(dx, dy);
    let movement;
    const learnedMovement = predictMovement(policy, state);
    if (learnedMovement && learnedMovement.confidence >= 0.30 && learnedMovement.action !== "none") {
      movement = learnedMovement.action;
    } else if (enemy.distance < 105) {
      movement = Math.abs(dx) > Math.abs(dy)
        ? (dx < 0 ? "d" : "a")
        : (dy < 0 ? "s" : "w");
    } else {
      const options = Math.abs(dx) > Math.abs(dy) ? ["w", "s"] : ["a", "d"];
      movement = leastPenalized(options, memory.directionPenalty ?? {});
      if (enemy.distance > 260) {
        const approach = moveKey(dx, dy);
        if (approach && (memory.directionPenalty?.[approach] ?? 0) <= (memory.directionPenalty?.[movement] ?? 0) + 1) {
          movement = approach;
        }
      }
    }
    const keys = [movement, shoot].filter(Boolean);
    const active = state.activeItem;
    const useActive = !!active && active.max > 0 && active.charge >= active.max;
    if (useActive) keys.push("space");
    return {
      kind: "attack",
      keys,
      durationMs: 155,
      reason: "Attack the nearest NPC while moving to avoid staying still.",
      target: enemy.position,
      useActive,
    };
  }

  const pickup = nearest(pickups.map((entity) => ({ position: entity.screenPosition, entity })), player);
  if (pickup && state.roomClear && pickup.distance > 28) {
    const key = moveKey(pickup.position.x - player.x, pickup.position.y - player.y);
    return {
      kind: "collect",
      keys: key ? [key] : [],
      durationMs: 170,
      reason: "Move toward the nearest pickup after the room has no NPC enemies.",
      target: pickup.position,
    };
  }

  if (state.roomClear) {
    const exit = chooseRoomExit(state, memory, player);
    const remainingX = exit.target.x - player.x;
    const remainingY = exit.target.y - player.y;
    const remainingDistance = Math.hypot(remainingX, remainingY);
    const key = remainingDistance < 42
      ? exit.key
      : moveKey(remainingX, remainingY);
    return {
      kind: "explore",
      keys: key ? [key] : [exit.key],
      durationMs: 180,
      reason: "Navigate toward a room exit; blocked exits are deprioritized using observed player movement.",
      target: exit.target,
      exitDirection: exit.direction,
      playerPosition: { x: player.x, y: player.y },
      missionGoal: mission?.goal ?? null,
    };
  }

  return {
    kind: "observe",
    keys: [],
    durationMs: 0,
    reason: "Room state is incomplete; observe again rather than inventing a target.",
    missionGoal: mission?.goal ?? null,
  };
}

function loadMemory(win) {
  const empty = {
    directionPenalty: {}, blockedExits: {}, explorationNoProgress: {},
    currentExit: null, damageEvents: 0, noDamageActions: 0, deaths: 0, records: [],
  };
  try {
    const parsed = JSON.parse(win.localStorage?.getItem(MEMORY_KEY) ?? "null");
    if (!parsed || typeof parsed !== "object") return empty;
    return {
      ...empty,
      ...parsed,
      noDamageActions: parsed.noDamageActions ?? parsed.successfulActions ?? empty.noDamageActions,
      directionPenalty: parsed.directionPenalty && typeof parsed.directionPenalty === "object"
        ? parsed.directionPenalty : {},
      blockedExits: parsed.blockedExits && typeof parsed.blockedExits === "object"
        ? parsed.blockedExits : {},
      explorationNoProgress: parsed.explorationNoProgress && typeof parsed.explorationNoProgress === "object"
        ? parsed.explorationNoProgress : {},
      currentExit: ["up", "right", "down", "left"].includes(parsed.currentExit)
        ? parsed.currentExit : null,
      records: Array.isArray(parsed.records) ? parsed.records.slice(-500) : [],
    };
  } catch {
    return empty;
  }
}

function saveMemory(win, memory) {
  try { win.localStorage?.setItem(MEMORY_KEY, JSON.stringify(memory)); } catch { /* storage can be disabled */ }
}

export function createAgentController(runtime, win = window, defaults = {}) {
  const intervalMs = Math.max(180, Math.min(1200, Number(defaults.intervalMs) || 420));
  const actionDurationMax = Math.max(80, Math.min(220, Number(defaults.actionDurationMax) || 190));
  const memory = loadMemory(win);
  if (!defaults.policy) {
    try {
      const savedPolicy = JSON.parse(win.localStorage?.getItem("isaac-ai-movement-policy-v1") ?? "null");
      if (isValidMovementPolicy(savedPolicy)) defaults.policy = savedPolicy;
    } catch { /* no saved model */ }
  }
  let mission = null;
  let running = false;
  let timer = null;
  let busy = false;
  let lastDamageCooldown = null;
  let previousAction = null;
  let policy = isValidMovementPolicy(defaults.policy) ? defaults.policy : null;
  let lastDecision = null;
  let lastError = null;
  let status = "idle";
  let ticks = 0;

  function record(record) {
    memory.records.push({ at: new Date().toISOString(), ...record });
    if (memory.records.length > 500) memory.records.splice(0, memory.records.length - 500);
    saveMemory(win, memory);
  }

  function extractPlayer(state, visual) {
    const entity = state.snapshot?.entities?.find((item) => item.type === ENTITY.PLAYER && item.screenPosition);
    if (entity) return { x: entity.screenPosition.x, y: entity.screenPosition.y, source: "entity-telemetry" };
    const candidate = visual?.perception?.playerCandidates?.length === 1
      ? visual.perception.playerCandidates[0] : null;
    if (candidate) return {
      x: candidate.center.x * visual.width,
      y: candidate.center.y * visual.height,
      source: "visual-tracker",
    };
    return null;
  }

  function makeState(state, visual) {
    const player = extractPlayer(state, visual);
    const entities = state.snapshot?.entities ?? [];
    const entityStatus = state.snapshot?.entityReadStatus ?? "unavailable";
    const playerSnapshot = state.snapshot?.players?.[0] ?? null;
    const hasNpc = entities.some((entity) => entity.type === ENTITY.NPC);
    return {
      alive: state.playerAlive,
      paused: state.paused,
      playerPosition: player,
      positionSource: player?.source ?? null,
      entities,
      roomClear: entityStatus === "available" ? !hasNpc : false,
      entityReadStatus: entityStatus,
      damageCooldown: playerSnapshot?.damageCooldown ?? null,
      activeItem: (playerSnapshot?.actives ?? []).find(Boolean) ?? null,
      frame: state.frame,
      viewport: state.viewport ?? null,
    };
  }

  function resetExplorationForRoomTransition(state) {
    if (previousAction?.kind !== "explore" || !previousAction.playerPosition ||
        !state.playerPosition) return false;
    const movement = distance(previousAction.playerPosition, state.playerPosition);
    const threshold = Math.max(state.viewport?.width ?? 640, state.viewport?.height ?? 360) * 0.40;
    if (movement <= threshold) return false;
    memory.blockedExits = {};
    memory.explorationNoProgress = {};
    memory.currentExit = null;
    previousAction = null;
    return true;
  }

  function updateExperience(state, decision) {
    if (previousAction?.kind === "explore" && previousAction.exitDirection &&
        previousAction.playerPosition && state.playerPosition) {
      const movement = distance(previousAction.playerPosition, state.playerPosition);
      const direction = previousAction.exitDirection;
      if (movement <= 1.5) {
        memory.explorationNoProgress[direction] =
          (memory.explorationNoProgress[direction] ?? 0) + 1;
        if (memory.explorationNoProgress[direction] >= 2) {
          memory.blockedExits[direction] = Math.min(2, (memory.blockedExits[direction] ?? 0) + 1);
          memory.explorationNoProgress[direction] = 0;
          if (memory.currentExit === direction) memory.currentExit = null;
        }
      } else {
        memory.explorationNoProgress[direction] = 0;
      }
    }
    if (lastDamageCooldown !== null && state.damageCooldown !== null &&
        state.damageCooldown > lastDamageCooldown && previousAction) {
      memory.damageEvents += 1;
      for (const key of previousAction.keys ?? []) {
        if (MOVE_KEYS.has(key)) memory.directionPenalty[key] = (memory.directionPenalty[key] ?? 0) + 1;
      }
      record({
        frame: state.frame,
        action: previousAction.kind,
        keys: previousAction.keys,
        outcome: "damage",
      });
    } else if (previousAction && previousAction.kind !== "observe" && previousAction.kind !== "wait") {
      memory.noDamageActions += 1;
      record({
        frame: state.frame,
        action: previousAction.kind,
        keys: previousAction.keys,
        outcome: "no-damage-observed",
      });
    }
    if (state.damageCooldown !== null) lastDamageCooldown = state.damageCooldown;
    previousAction = decision;
    saveMemory(win, memory);
  }


  async function observe() {
    const state = runtime.read();
    if (!state.ok) return { ok: false, reason: state.reason };
    let visual = null;
    const hasPlayerEntity = state.snapshot?.entities?.some((entity) =>
      entity.type === ENTITY.PLAYER && entity.screenPosition);
    if (!hasPlayerEntity) {
      visual = await runtime.observeVisual();
      if (!visual.ok) return { ok: false, reason: visual.reason, state };
    }
    return { ok: true, state: makeState(state, visual), raw: state };
  }

  async function execute(decision) {
    const keys = [...new Set(decision.keys ?? [])];
    if (keys.some((key) => !MOVE_KEYS.has(key) && !FIRE_KEYS.has(key) && key !== "space")) {
      throw new Error("Agent produced an unsupported input key");
    }
    if (!keys.length || decision.durationMs <= 0) return;
    const duration = Math.min(actionDurationMax, Math.max(80, decision.durationMs));
    try {
      for (const key of keys) runtime.press(key);
      await new Promise((resolve) => win.setTimeout(resolve, duration));
    } finally {
      runtime.releaseAll();
    }
  }

  async function step() {
    if (busy) return { ok: false, reason: "agent step already running" };
    busy = true;
    try {
      if (win.document?.hidden) {
        runtime.releaseAll();
        status = "tab-hidden";
        return { ok: false, reason: "tab hidden; inputs released" };
      }
      const observed = await observe();
      if (!observed.ok) {
        runtime.releaseAll();
        status = "waiting-for-observation";
        return observed;
      }
      const state = observed.state;
      if (!state.alive) {
        runtime.releaseAll();
        running = false;
        status = "lost";
        memory.deaths += 1;
        record({ frame: state.frame, action: "run", outcome: "lost" });
        return { ok: true, status, state };
      }
      if (state.paused) {
        runtime.releaseAll();
        status = "paused";
        return { ok: true, status, state };
      }
      if (!state.playerPosition) {
        runtime.releaseAll();
        status = "player-not-detected";
        return { ok: true, status, state };
      }

      resetExplorationForRoomTransition(state);
      const decision = planAgentAction(state, mission, memory, {}, policy);
      updateExperience(state, decision);
      lastDecision = decision;
      ticks += 1;
      status = decision.kind;
      await execute(decision);
      return { ok: true, status, decision, state, ticks };
    } catch (error) {
      runtime.releaseAll();
      lastError = String(error?.message ?? error);
      status = "error";
      running = false;
      return { ok: false, status, reason: lastError };
    } finally {
      busy = false;
    }
  }

  async function loop() {
    if (!running) return;
    await step();
    if (running) timer = win.setTimeout(loop, intervalMs);
  }

  function start(nextMission = {}) {
    if (running) return currentStatus();
    const character = String(nextMission.character ?? "unknown").trim();
    const goal = String(nextMission.goal ?? "mom").trim();
    if (!character || !goal) throw new TypeError("mission character and goal are required");
    mission = { character, goal };
    running = true;
    status = "starting";
    lastError = null;
    timer = win.setTimeout(loop, 0);
    return currentStatus();
  }

  function stop() {
    running = false;
    if (timer !== null) win.clearTimeout?.(timer);
    timer = null;
    runtime.releaseAll();
    status = "stopped";
    return currentStatus();
  }

  function currentStatus() {
    return {
      active: running,
      status,
      mission,
      version: AGENT_VERSION,
      policy: policy ? { trained: true, training: policy.training ?? null } : { trained: false },
      ticks,
      lastDecision,
      lastError,
      memory: {
        damageEvents: memory.damageEvents,
        noDamageActions: memory.noDamageActions,
        deaths: memory.deaths,
        directionPenalty: { ...memory.directionPenalty },
        records: memory.records.length,
      },
    };
  }

  return {
    start,
    stop,
    step,
    status: currentStatus,
    history: () => memory.records.slice(),
    train(demonstrations, options = {}) {
      const samples = Array.isArray(demonstrations) ? demonstrations : demonstrations?.samples;
      const result = trainMovementPolicy(samples, options);
      if (!result.ok) return result;
      policy = result.policy;
      try { win.localStorage?.setItem("isaac-ai-movement-policy-v1", JSON.stringify(policy)); } catch { /* storage can be disabled */ }
      return { ok: true, policy: { ...policy, weights: undefined } };
    },
    loadPolicy(nextPolicy) {
      if (!isValidMovementPolicy(nextPolicy)) return { ok: false, reason: "Invalid movement policy schema." };
      policy = nextPolicy;
      try { win.localStorage?.setItem("isaac-ai-movement-policy-v1", JSON.stringify(policy)); } catch { /* storage can be disabled */ }
      return { ok: true, trained: true };
    },
  };
}
