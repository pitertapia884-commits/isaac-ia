import assert from "node:assert/strict";
import test from "node:test";
import { analyzeImageData, VISION_VERSION } from "./vision.mjs";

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
  assert.deepEqual(result.dimensions, { width: 64, height: 36 });
  assert.equal(result.grid.columns, 32);
  assert.equal(result.grid.rows, 18);
  assert.equal(result.grid.rgb.length, 32 * 18);
  assert.equal(result.semanticStatus, "unclassified");
  assert.deepEqual(result.candidates, []);
});

test("visual extractor finds contrast regions without inventing labels", () => {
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
  assert.ok(result.candidates.some((candidate) =>
    candidate.center.x > 0.3 && candidate.center.x < 0.7 &&
    candidate.center.y > 0.2 && candidate.center.y < 0.8));
});

test("visual extractor rejects invalid image data", () => {
  assert.throws(() => analyzeImageData(null), /ImageData/);
  assert.throws(() => analyzeImageData({ width: 4, height: 4, data: [] }), /ImageData/);
});
