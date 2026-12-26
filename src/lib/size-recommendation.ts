export type SizeChartEntry = {
  height: readonly [number, number];
  width: readonly [number, number];
};

// Approximate adult clothing measurements in centimetres. Width represents
// chest/body circumference; product-specific charts can replace this map.
const SIZE_CHART: Record<string, SizeChartEntry> = {
  S: { height: [160, 170], width: [90, 100] },
  M: { height: [170, 178], width: [100, 108] },
  L: { height: [178, 186], width: [108, 116] },
  XL: { height: [186, 194], width: [116, 124] },
  XXL: { height: [194, 202], width: [124, 132] },
};

// Some thobes use numeric clothing sizes rather than letter sizes.
const NUMERIC_SIZE_ALIASES: Record<string, string> = {
  "54": "S",
  "56": "M",
  "58": "L",
  "60": "XL",
};

function chartForSize(size: string): SizeChartEntry | undefined {
  const normalized = size.trim().toUpperCase();
  return SIZE_CHART[NUMERIC_SIZE_ALIASES[normalized] ?? normalized];
}

export function getSizeChartEntry(size: string): SizeChartEntry | undefined {
  return chartForSize(size);
}

export function supportsSizeRecommendation(
  sizes: readonly string[] | undefined,
  category?: string,
): boolean {
  if (!sizes?.length || category === "shoes" || category === "accessories") {
    return false;
  }
  return sizes.some((size) => chartForSize(size) !== undefined);
}

/**
 * Recommend the closest available clothing size. Width is weighted more than
 * height because it usually has the greater effect on garment fit.
 */
export function recommendSize({
  sizes,
  height,
  width,
}: {
  sizes: readonly string[];
  height: number;
  width: number;
}): string | null {
  if (
    !Number.isFinite(height) ||
    !Number.isFinite(width) ||
    height < 120 ||
    height > 220 ||
    width < 50 ||
    width > 180
  ) {
    return null;
  }

  let best: { size: string; score: number } | null = null;

  for (const rawSize of sizes) {
    const size = rawSize.trim();
    const chart = chartForSize(size);
    if (!size || !chart) continue;

    const heightCenter = (chart.height[0] + chart.height[1]) / 2;
    const widthCenter = (chart.width[0] + chart.width[1]) / 2;
    const heightHalfRange = Math.max((chart.height[1] - chart.height[0]) / 2, 1);
    const widthHalfRange = Math.max((chart.width[1] - chart.width[0]) / 2, 1);
    const score =
      (Math.abs(width - widthCenter) / widthHalfRange) * 2 +
      Math.abs(height - heightCenter) / heightHalfRange;

    if (!best || score < best.score) best = { size, score };
  }

  return best?.size ?? null;
}
