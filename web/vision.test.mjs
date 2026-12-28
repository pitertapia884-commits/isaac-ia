import assert from "node:assert/strict";
import test from "node:test";
import { analyzeImageData, detectPlayerCandidates, VISION_VERSION } from "./vision.mjs";

function image(width, height, color = [80, 80, 80]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data.set([...color, 255], i * 4);
  }
  return { width, height, data };
}

test("visual extractor returns a normalized color grid", () => {
  const result = analyzeImageData(image(64, 36));
  assert.equal(result.version, VISION_VERSION);
  assert.equal(result.version, 3);
  assert.deepEqual(result.dimensions, { width: 64, height: 36 });
  assert.equal(result.grid.columns, 32);
  assert.equal(result.grid.rows, 18);
  assert.equal(result.grid.rgb.length, 32 * 18);
  assert.equal(result.semanticStatus, "unclassified");
  assert.deepEqual(result.candidates, []);
});

test("visual extractor finds candidate geometry and color descriptors", () => {
  const frame = image(96, 72, [70, 70, 70]);
  for (let y = 24; y < 48; y += 1) {
    for (let x = 36; x < 60; x += 1) {
      frame.data.set([220, 30, 40, 255], (y * frame.width + x) * 4);
    }
  }
  const result = analyzeImageData(frame, {
    columns: 24, rows: 18, contrastThreshold: 18, minRegionCells: 2,
  });
  assert.ok(result.candidates.length > 0);
  assert.ok(result.candidates.every((candidate) => candidate.label === "unknown"));
  assert.ok(result.candidates.every((candidate) => candidate.confidence === null));
  const candidate = result.candidates.find((item) =>
    item.center.x > 0.3 && item.center.x < 0.7 &&
    item.center.y > 0.2 && item.center.y < 0.8);
  assert.ok(candidate);
  assert.ok(candidate.geometry.area > 0);
  assert.ok(candidate.geometry.aspectRatio > 0);
  assert.ok(candidate.geometry.fillRatio > 0 && candidate.geometry.fillRatio <= 1);
  assert.equal(candidate.geometry.boxCells.width, Math.round(candidate.bounds.width * 24));
  assert.equal(candidate.geometry.boxCells.height, Math.round(candidate.bounds.height * 18));
  assert.ok(candidate.meanColor.r > 70 && candidate.meanColor.r < 220);
  assert.ok(candidate.meanColor.g > 30 && candidate.meanColor.g < 70);
  assert.ok(candidate.meanColor.b > 40 && candidate.meanColor.b < 70);
  assert.equal(candidate.meanLuminance > 0, true);
  assert.ok(candidate.colorVariance.r > 0);
  assert.ok(candidate.colorVariance.g > 0);
  assert.ok(candidate.colorVariance.b > 0);
  assert.equal(typeof candidate.meanContrast, "number");
});

test("visual extractor rejects invalid image data", () => {
  assert.throws(() => analyzeImageData(null), /ImageData/);
  assert.throws(() => analyzeImageData({ width: 4, height: 4, data: [] }), /ImageData/);
});


test("player detector proposes a compact pale sprite and ignores HUD-side blobs", () => {
  const frame = image(320, 240, [45, 30, 25]);
  const paint = (x0, y0, x1, y1, color = [225, 165, 160]) => {
    for (let y = y0; y < y1; y += 1) {
      for (let x = x0; x < x1; x += 1) {
        frame.data.set([...color, 255], (y * frame.width + x) * 4);
      }
    }
  };
  // Head and body are separated by a small gap, as in the inspected live frame.
  paint(150, 58, 178, 74);
  paint(155, 76, 173, 92);
  paint(10, 20, 25, 35); // HUD-like pale patch outside the playfield center.
  paint(20, 200, 70, 238); // Large HUD-like panel near the lower edge.
  paint(140, 160, 158, 178); // Small pale fragment, not player-sized.

  const candidates = detectPlayerCandidates(frame);
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].label, "player_candidate");
  assert.equal(candidates[0].confidence, null);
  assert.ok(Math.abs(candidates[0].center.x - 0.5) < 0.03);
  assert.ok(candidates[0].center.y > 0.3 && candidates[0].center.y < 0.6);
  assert.ok(candidates[0].geometry.width >= 28);
  assert.ok(candidates[0].geometry.height >= 28);
  assert.ok(candidates.every((candidate) => candidate.center.y < 0.82));
});

test("player detector returns no semantic claim for a flat frame", () => {
  const result = analyzeImageData(image(64, 36));
  assert.deepEqual(result.playerCandidates, []);
  assert.equal(result.semanticStatus, "unclassified");
});
