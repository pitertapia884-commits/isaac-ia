import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const source = await readFile(new URL("./telemetry.js", import.meta.url), "utf8");
const encoded = Buffer.from(source).toString("base64");
const { readRunSnapshot } = await import(`data:text/javascript;base64,${encoded}`);

function createMemory() {
  const words = new Map();
  const bytes = new Map();

  return {
    u32(address) {
      return words.get(address) ?? 0;
    },
    u8(address) {
      return bytes.get(address) ?? 0;
    },
    set32(address, value) {
      words.set(address, value >>> 0);
    },
    set8(address, value) {
      bytes.set(address, value & 0xff);
    },
    setFloat(address, value) {
      const buffer = new ArrayBuffer(4);
      const view = new DataView(buffer);
      view.setFloat32(0, value, true);
      words.set(address, view.getUint32(0, true));
    },
  };
}

test("readRunSnapshot maps a simulated run to the Rust JSON schema", () => {
  const G = createMemory();
  const manager = 0x1000;
  const game = 0x2000;
  const playerVector = 0x3000;
  const player = 0x4000;
  const collectibles = 0x5000;
  const itemVector = 0x6000;
  const item = 0x7000;

  G.set32(0x00c7169c, manager);
  G.set32(0x00c71678, game);
  G.set32(game + 0x1baa8, playerVector);
  G.set32(game + 0x1baac, playerVector + 4);
  G.set32(playerVector, player);
  G.set32(game + 0x264f8, 604);
  G.set32(game + 0x26508, 2);
  G.set32(game + 0x23a74, 0);

  G.set8(player + 0x173, 0);
  G.set8(player + 0x1361, 1);
  G.set32(player + 0x13c0, 0);
  G.set32(player + 0x1364, 5);
  G.set32(player + 0x13bc, 12);

  G.set32(player + 0x1580, 7);
  G.set32(player + 0x1588, 3);
  G.set32(player + 0x158c, 1);
  G.set32(player + 0x1590, 2);

  G.set32(manager + 0x2a404, itemVector);
  G.set32(manager + 0x2a408, itemVector + 0x20);
  G.set32(itemVector + 7 * 4, item);
  G.set32(item + 0x74, 6);
  G.set32(item + 0xac, 1);

  G.set32(player + 0x17a0, 42);
  G.set32(player + 0x17a4, 1);
  G.set32(player + 0x17a8, 0);
  G.set32(player + 0x17ac, 2);
  G.set32(player + 0x16c0, 11);
  G.set32(player + 0x16c4, 12);

  G.set32(player + 0x16c8, collectibles);
  G.set32(player + 0x16cc, collectibles + 32);
  G.set32(collectibles + 4, 2);
  G.set32(collectibles + 28, 1);

  const snapshot = readRunSnapshot(G);

  assert.deepEqual(snapshot, {
    game,
    entities: [],
    entityReadStatus: "available",
    players: [{
      ptr: player,
      dead: false,
      type: 0,
      bombs: 5,
      goldenBomb: true,
      damageCooldown: 12,
      actives: [
        { id: 7, charge: 3, battery: 1, subcharge: 2, max: 6, timed: true, special: false },
        null,
        null,
        null,
      ],
      pockets: [
        { id: 42, kind: 1 },
        { id: 0, kind: 2 },
        null,
        null,
      ],
      trinkets: [11, 12],
      collectibleCounts: [
        { id: 1, count: 2 },
        { id: 7, count: 1 },
      ],
      collectibles: 3,
    }],
    frame: 604,
    shake: 2,
    pause: 0,
  });
});

test("readRunSnapshot returns null for missing or invalid game memory", () => {
  assert.equal(readRunSnapshot(null), null);
  assert.equal(readRunSnapshot({ u8() { return 0; }, u32() { return 0; } }), null);

  const G = createMemory();
  G.set32(0x00c7169c, 0x1000);
  G.set32(0x00c71678, 0x2000);
  G.set32(0x2000 + 0x1baa8, 0x3000);
  G.set32(0x2000 + 0x1baac, 0x3001);
  assert.equal(readRunSnapshot(G), null);
});

test("readRunSnapshot reads bounded entity identities and screen positions", () => {
  const G = createMemory();
  const manager = 0x1000;
  const game = 0x2000;
  const playerVector = 0x3000;
  const player = 0x4000;
  const entityArray = 0x8000;
  const playerEntity = 0x9000;
  const enemyEntity = 0xa000;
  const projectileEntity = 0xb000;
  const pickupEntity = 0xc000;

  G.set32(0x00c7169c, manager);
  G.set32(0x00c71678, game);
  G.set32(game + 0x1baa8, playerVector);
  G.set32(game + 0x1baac, playerVector + 4);
  G.set32(playerVector, player);
  G.set32(game + 0x264f8, 700);
  G.set32(game + 0x125c, entityArray);
  G.set32(game + 0x1264, 4);
  G.setFloat(game + 0x1204, 100);
  G.setFloat(game + 0x1208, 50);

  G.set32(entityArray, playerEntity);
  G.set32(entityArray + 4, enemyEntity);
  G.set32(entityArray + 8, projectileEntity);
  G.set32(entityArray + 12, pickupEntity);

  const entity = (ptr, type, variant, subtype, x, y) => {
    G.set32(ptr + 0x28, type);
    G.set32(ptr + 0x2c, variant);
    G.set32(ptr + 0x30, subtype);
    G.setFloat(ptr + 0x33c, x);
    G.setFloat(ptr + 0x340, y);
  };
  entity(playerEntity, 1, 0, 0, 480, 270);
  entity(enemyEntity, 10, 2, 0, 620, 270);
  entity(projectileEntity, 9, 0, 0, 450, 250);
  entity(pickupEntity, 5, 100, 1, 520, 300);

  const snapshot = readRunSnapshot(G);
  assert.equal(snapshot.entityReadStatus, "available");
  assert.deepEqual(snapshot.entities, [
    { ptr: playerEntity, type: 1, variant: 0, subtype: 0,
      position: { x: 480, y: 270 }, screenPosition: { x: 380, y: 220 } },
    { ptr: enemyEntity, type: 10, variant: 2, subtype: 0,
      position: { x: 620, y: 270 }, screenPosition: { x: 520, y: 220 } },
    { ptr: projectileEntity, type: 9, variant: 0, subtype: 0,
      position: { x: 450, y: 250 }, screenPosition: { x: 350, y: 200 } },
    { ptr: pickupEntity, type: 5, variant: 100, subtype: 1,
      position: { x: 520, y: 300 }, screenPosition: { x: 420, y: 250 } },
  ]);
});

test("readRunSnapshot rejects an implausible entity count without scanning memory", () => {
  const G = createMemory();
  G.set32(0x00c7169c, 0x1000);
  G.set32(0x00c71678, 0x2000);
  G.set32(0x2000 + 0x1baa8, 0x3000);
  G.set32(0x2000 + 0x1baac, 0x3004);
  G.set32(0x2000 + 0x125c, 0x4000);
  G.set32(0x2000 + 0x1264, 513);
  G.set32(0x4000, 0x5000);
  const snapshot = readRunSnapshot(G);
  assert.equal(snapshot.entityReadStatus, "invalid-count");
  assert.deepEqual(snapshot.entities, []);
});

