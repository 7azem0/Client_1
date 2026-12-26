export type SizeChartEntry = {
  height: readonly [number, number];
  weight: readonly [number, number];
};

// Approximate adult clothing measurements: height in centimetres and weight
// in kilograms. Product-specific charts can replace this map.
const SIZE_CHART: Record<string, SizeChartEntry> = {
  S: { height: [160, 170], weight: [50, 65] },
  M: { height: [170, 178], weight: [65, 80] },
  L: { height: [178, 186], weight: [80, 95] },
  XL: { height: [186, 194], weight: [95, 110] },
  XXL: { height: [194, 202], weight: [110, 125] },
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
 * Recommend the closest available clothing size. Weight is weighted more than
 * height because it usually has the greater effect on garment fit.
 */
export function recommendSize({
  sizes,
  height,
  weight,
}: {
  sizes: readonly string[];
  height: number;
  weight: number;
}): string | null {
  if (
    !Number.isFinite(height) ||
    !Number.isFinite(weight) ||
    height < 120 ||
    height > 220 ||
    weight < 30 ||
    weight > 200
  ) {
    return null;
  }

  let best: { size: string; score: number } | null = null;

  for (const rawSize of sizes) {
    const size = rawSize.trim();
    const chart = chartForSize(size);
    if (!size || !chart) continue;

    const heightCenter = (chart.height[0] + chart.height[1]) / 2;
    const weightCenter = (chart.weight[0] + chart.weight[1]) / 2;
    const heightHalfRange = Math.max((chart.height[1] - chart.height[0]) / 2, 1);
    const weightHalfRange = Math.max((chart.weight[1] - chart.weight[0]) / 2, 1);
    const score =
      (Math.abs(weight - weightCenter) / weightHalfRange) * 2 +
      Math.abs(height - heightCenter) / heightHalfRange;

    if (!best || score < best.score) best = { size, score };
  }

  return best?.size ?? null;
}
