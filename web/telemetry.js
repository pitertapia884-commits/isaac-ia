// Read-only browser telemetry for the tboi.online WebAssembly port.
// Field offsets and meanings are taken from the port's touch_game.mjs:
// https://github.com/chiikabu/the-browsing-of-isaac/blob/main/scripts/recomp/web/touch_game.mjs
// This module does not write to guest memory or send game inputs.

const MANAGER_PTR = 0x00c7169c;
const GAME_PTR = 0x00c71678;

const GAME_PLAYERS = 0x1baa8;
const GAME_SHAKE = 0x26508;
const GAME_PAUSE = 0x23a74;
const GAME_FRAME = 0x264f8;
const GAME_ENTITY_ARRAY = 0x125c;
const GAME_ENTITY_COUNT = 0x1264;
const GAME_CAMERA_X = 0x1204;
const GAME_CAMERA_Y = 0x1208;

// Entity layout recovered by the port's render host: Entity+0x28 type,
// +0x2c variant, +0x30 subtype, +0x33c world position (two f32 values).
const ENTITY_TYPE = 0x28;
const ENTITY_VARIANT = 0x2c;
const ENTITY_SUBTYPE = 0x30;
const ENTITY_POSITION = 0x33c;
const MAX_ENTITIES = 512;

const E_DEAD = 0x173;
const P_GOLDEN_BOMB = 0x1361;
const P_BOMBS = 0x1364;
const P_DAMAGE_COOLDOWN = 0x13bc;
const P_TYPE = 0x13c0;
const P_ACTIVES = 0x1580;
const P_TRINKETS = 0x16c0;
const P_COLLECTIBLES = 0x16c8;
const P_POCKETS = 0x17a0;

const ITEM_CONFIG = 0x2a404;
const ITEM_MAX_CHARGES = 0x74;
const ITEM_CHARGE_TYPE = 0xac;

const A_CHARGE = 0x08;
const A_BATTERY = 0x0c;
const A_SUBCHARGE = 0x10;

const POCKET_ACTIVE = 2;
const MAX_PLAYER_VECTOR_BYTES = 64;
const MAX_COLLECTIBLE_VECTOR_BYTES = 0x4000;

const s32 = (value) => value | 0;

function readItemInfo(G, manager, id) {
  if (id <= 0) return null;

  const config = manager + ITEM_CONFIG;
  const begin = G.u32(config);
  const end = G.u32(config + 4);
  if (!begin || end <= begin || id >= (end - begin) / 4) return null;

  const item = G.u32(begin + id * 4);
  if (!item) return null;

  const chargeType = G.u32(item + ITEM_CHARGE_TYPE);
  return {
    max: s32(G.u32(item + ITEM_MAX_CHARGES)),
    timed: chargeType === 1,
    special: chargeType === 2,
  };
}

function readActiveItem(G, manager, player, slot) {
  const desc = player + P_ACTIVES + slot * 0x20;
  const id = s32(G.u32(desc));
  if (id <= 0) return null;

  const info = readItemInfo(G, manager, id) ?? {
    max: 0,
    timed: false,
    special: false,
  };

  return {
    id,
    charge: s32(G.u32(desc + A_CHARGE)),
    battery: s32(G.u32(desc + A_BATTERY)),
    subcharge: s32(G.u32(desc + A_SUBCHARGE)),
    ...info,
  };
}

function readCollectibleCounts(G, player) {
  const begin = G.u32(player + P_COLLECTIBLES);
  const end = G.u32(player + P_COLLECTIBLES + 4);

  if (
    !begin ||
    end <= begin ||
    end - begin > MAX_COLLECTIBLE_VECTOR_BYTES ||
    (begin & 3) !== 0 ||
    (end & 3) !== 0
  ) {
    return [];
  }

  const counts = [];
  for (let address = begin; address < end; address += 4) {
    const count = s32(G.u32(address));
    if (count > 0) {
      counts.push({ id: (address - begin) / 4, count });
    }
  }
  return counts;
}

function readCollectibleTotal(G, player) {
  return readCollectibleCounts(G, player).reduce(
    (total, item) => total + item.count,
    0,
  );
}

function floatFromBits(bits) {
  const buffer = new ArrayBuffer(4);
  const view = new DataView(buffer);
  view.setUint32(0, bits >>> 0, true);
  return view.getFloat32(0, true);
}

function readEntitySnapshots(G, game) {
  try {
    const array = G.u32(game + GAME_ENTITY_ARRAY);
    const count = G.u32(game + GAME_ENTITY_COUNT);
    if (count > MAX_ENTITIES) return { entities: [], entityReadStatus: "invalid-count" };
    if (count === 0) return { entities: [], entityReadStatus: "available" };
    if (!array || array > 0xffffffff - count * 4) {
      return { entities: [], entityReadStatus: "invalid-array" };
    }

    const cameraX = floatFromBits(G.u32(game + GAME_CAMERA_X));
    const cameraY = floatFromBits(G.u32(game + GAME_CAMERA_Y));
    const entities = [];
    for (let index = 0; index < count; index += 1) {
      try {
        const ptr = G.u32(array + index * 4);
        if (!ptr || ptr > 0xffffffff - ENTITY_POSITION - 8) continue;
        const type = s32(G.u32(ptr + ENTITY_TYPE));
        const variant = s32(G.u32(ptr + ENTITY_VARIANT));
        const subtype = s32(G.u32(ptr + ENTITY_SUBTYPE));
        const x = floatFromBits(G.u32(ptr + ENTITY_POSITION));
        const y = floatFromBits(G.u32(ptr + ENTITY_POSITION + 4));
        if (!Number.isFinite(x) || !Number.isFinite(y) ||
            Math.abs(x) > 8192 || Math.abs(y) > 8192) continue;
        entities.push({
          ptr,
          type,
          variant,
          subtype,
          position: { x, y },
          screenPosition: Number.isFinite(cameraX) && Number.isFinite(cameraY)
            ? { x: x - cameraX, y: y - cameraY }
            : null,
        });
      } catch {
        // A stale entity pointer is skipped without discarding the player snapshot.
      }
    }
    return { entities, entityReadStatus: "available" };
  } catch {
    return { entities: [], entityReadStatus: "unavailable" };
  }
}

function readPlayerSnapshot(G, manager, player) {
  const pockets = [];

  for (let slot = 0; slot < 4; slot += 1) {
    const address = player + P_POCKETS + slot * 8;
    const id = s32(G.u32(address));
    const kind = s32(G.u32(address + 4));

    pockets.push(id > 0 || kind === POCKET_ACTIVE ? { id, kind } : null);
  }

  return {
    ptr: player,
    dead: G.u8(player + E_DEAD) !== 0,
    type: s32(G.u32(player + P_TYPE)),
    bombs: s32(G.u32(player + P_BOMBS)),
    goldenBomb: G.u8(player + P_GOLDEN_BOMB) !== 0,
    damageCooldown: s32(G.u32(player + P_DAMAGE_COOLDOWN)),
    actives: [0, 1, 2, 3].map((slot) =>
      readActiveItem(G, manager, player, slot),
    ),
    pockets,
    trinkets: [
      s32(G.u32(player + P_TRINKETS)),
      s32(G.u32(player + P_TRINKETS + 4)),
    ],
    collectibleCounts: readCollectibleCounts(G, player),
    collectibles: readCollectibleTotal(G, player),
  };
}

// Returns null when the game/player structures are unavailable or inconsistent.
// The returned keys match Rust's RunSnapshot and PlayerSnapshot JSON schema.
export function readRunSnapshot(G) {
  try {
    if (!G || typeof G.u8 !== "function" || typeof G.u32 !== "function") {
      return null;
    }

    const manager = G.u32(MANAGER_PTR);
    const game = G.u32(GAME_PTR);
    if (!manager || !game) return null;

    const begin = G.u32(game + GAME_PLAYERS);
    const end = G.u32(game + GAME_PLAYERS + 4);

    if (
      !begin ||
      end <= begin ||
      end - begin > MAX_PLAYER_VECTOR_BYTES ||
      (end - begin) % 4 !== 0
    ) {
      return null;
    }

    const players = [];
    for (let address = begin; address < end; address += 4) {
      const player = G.u32(address);
      if (player) players.push(readPlayerSnapshot(G, manager, player));
    }

    const entityState = readEntitySnapshots(G, game);
    return {
      game,
      players,
      ...entityState,
      frame: G.u32(game + GAME_FRAME),
      shake: s32(G.u32(game + GAME_SHAKE)),
      pause: G.u32(game + GAME_PAUSE),
    };
  } catch {
    return null;
  }
}
