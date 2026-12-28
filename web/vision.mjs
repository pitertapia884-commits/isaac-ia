// Lightweight, dependency-free visual feature extraction for Isaac frames.
// Candidate regions carry geometry and color descriptors for later labeling and
// classifier training. This module deliberately does not guess semantic classes.
export const VISION_VERSION = 2;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function luminance(r, g, b) {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function analyzeImageData(imageData, {
  columns = 32,
  rows = 18,
  contrastThreshold = 22,
  minRegionCells = 2,
  maxRegions = 80,
} = {}) {
  const width = Number(imageData?.width);
  const height = Number(imageData?.height);
  const pixels = imageData?.data;
  if (!Number.isInteger(width) || !Number.isInteger(height) ||
      width <= 0 || height <= 0 || !pixels || pixels.length < width * height * 4) {
    throw new TypeError("valid RGBA ImageData is required");
  }

  const cols = clamp(Math.floor(columns), 4, 96);
  const rowCount = clamp(Math.floor(rows), 4, 54);
  const cells = [];
  for (let gy = 0; gy < rowCount; gy += 1) {
    const y0 = Math.floor(gy * height / rowCount);
    const y1 = Math.max(y0 + 1, Math.floor((gy + 1) * height / rowCount));
    for (let gx = 0; gx < cols; gx += 1) {
      const x0 = Math.floor(gx * width / cols);
      const x1 = Math.max(x0 + 1, Math.floor((gx + 1) * width / cols));
      let r = 0, g = 0, b = 0, count = 0;
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          const i = (y * width + x) * 4;
          r += pixels[i]; g += pixels[i + 1]; b += pixels[i + 2];
          count += 1;
        }
      }
      r /= count; g /= count; b /= count;
      cells.push({ x: gx, y: gy, r, g, b, luma: luminance(r, g, b) });
    }
  }

  // Local contrast separates visually distinctive patches from broad floor
  // regions. It is a proposal generator, not a semantic object detector.
  const mask = new Uint8Array(cells.length);
  const contrast = new Float32Array(cells.length);
  for (let y = 1; y < rowCount - 1; y += 1) {
    for (let x = 1; x < cols - 1; x += 1) {
      const i = y * cols + x;
      const c = cells[i];
      const neighbours = [
        cells[i - 1], cells[i + 1],
        cells[i - cols], cells[i + cols],
      ];
      const delta = neighbours.reduce((sum, n) =>
        sum + Math.abs(c.r - n.r) + Math.abs(c.g - n.g) + Math.abs(c.b - n.b), 0) / 4;
      contrast[i] = delta;
      if (delta >= contrastThreshold) mask[i] = 1;
    }
  }

  const visited = new Uint8Array(cells.length);
  const regions = [];
  for (let seed = 0; seed < mask.length && regions.length < maxRegions; seed += 1) {
    if (!mask[seed] || visited[seed]) continue;
    const queue = [seed];
    visited[seed] = 1;
    let minX = cols, minY = rowCount, maxX = -1, maxY = -1;
    let sumR = 0, sumG = 0, sumB = 0, sumLuma = 0, sumContrast = 0;
    let sumR2 = 0, sumG2 = 0, sumB2 = 0;
    for (let q = 0; q < queue.length; q += 1) {
      const index = queue[q];
      const cell = cells[index];
      minX = Math.min(minX, cell.x); minY = Math.min(minY, cell.y);
      maxX = Math.max(maxX, cell.x); maxY = Math.max(maxY, cell.y);
      sumR += cell.r; sumG += cell.g; sumB += cell.b;
      sumR2 += cell.r * cell.r; sumG2 += cell.g * cell.g; sumB2 += cell.b * cell.b;
      sumLuma += cell.luma;
      sumContrast += contrast[index];
      const x = cell.x, y = cell.y;
      const neighbours = [
        x > 0 ? index - 1 : -1,
        x + 1 < cols ? index + 1 : -1,
        y > 0 ? index - cols : -1,
        y + 1 < rowCount ? index + cols : -1,
      ];
      for (const next of neighbours) {
        if (next >= 0 && mask[next] && !visited[next]) {
          visited[next] = 1;
          queue.push(next);
        }
      }
    }
    if (queue.length < minRegionCells) continue;
    const n = queue.length;
    const boxWidth = maxX - minX + 1;
    const boxHeight = maxY - minY + 1;
    const meanR = sumR / n, meanG = sumG / n, meanB = sumB / n;
    const variance = (sum, sumSquares) => Math.max(0, sumSquares / n - (sum / n) ** 2);
    regions.push({
      id: regions.length,
      label: "unknown",
      confidence: null,
      cells: n,
      geometry: {
        area: Number((n / (cols * rowCount)).toFixed(6)),
        aspectRatio: Number((boxWidth / boxHeight).toFixed(4)),
        fillRatio: Number((n / (boxWidth * boxHeight)).toFixed(4)),
        boxCells: { width: boxWidth, height: boxHeight },
      },
      bounds: {
        x: minX / cols, y: minY / rowCount,
        width: boxWidth / cols,
        height: boxHeight / rowCount,
      },
      center: {
        x: (minX + maxX + 1) / (2 * cols),
        y: (minY + maxY + 1) / (2 * rowCount),
      },
      meanColor: {
        r: Math.round(meanR),
        g: Math.round(meanG),
        b: Math.round(meanB),
      },
      colorVariance: {
        r: Number(variance(sumR, sumR2).toFixed(2)),
        g: Number(variance(sumG, sumG2).toFixed(2)),
        b: Number(variance(sumB, sumB2).toFixed(2)),
      },
      meanLuminance: Number((sumLuma / n).toFixed(2)),
      meanContrast: Number((sumContrast / n).toFixed(2)),
    });
  }

  const colorGrid = cells.map(({ r, g, b }) => [
    Math.round(r / 8) * 8,
    Math.round(g / 8) * 8,
    Math.round(b / 8) * 8,
  ]);
  return {
    version: VISION_VERSION,
    source: "browser-frame",
    dimensions: { width, height },
    grid: { columns: cols, rows: rowCount, rgb: colorGrid },
    candidates: regions,
    semanticStatus: "unclassified",
    note: "Candidate regions include normalized geometry and color descriptors; semantic labels remain unknown until supported by labeled examples or a validated detector.",
  };
}
