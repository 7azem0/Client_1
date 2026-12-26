import assert from "node:assert/strict";
import {
  getSizeChartEntry,
  recommendSize,
  supportsSizeRecommendation,
} from "../src/lib/size-recommendation";

const letterSizes = ["S", "M", "L", "XL", "XXL"];

assert.deepEqual(getSizeChartEntry("54")?.weight, [50, 65]);
assert.equal(getSizeChartEntry("40"), undefined);
assert.equal(recommendSize({ sizes: letterSizes, height: 165, weight: 57.5 }), "S");
assert.equal(recommendSize({ sizes: letterSizes, height: 174, weight: 72.5 }), "M");
assert.equal(recommendSize({ sizes: letterSizes, height: 182, weight: 87.5 }), "L");
assert.equal(recommendSize({ sizes: letterSizes, height: 190, weight: 102.5 }), "XL");
assert.equal(recommendSize({ sizes: letterSizes, height: 198, weight: 117.5 }), "XXL");

assert.equal(
  recommendSize({ sizes: ["54", "56", "58", "60"], height: 174, weight: 72.5 }),
  "56",
);
assert.equal(recommendSize({ sizes: letterSizes, height: 100, weight: 57.5 }), null);
assert.equal(recommendSize({ sizes: letterSizes, height: 174, weight: 20 }), null);
assert.equal(recommendSize({ sizes: ["40", "41"], height: 174, weight: 72.5 }), null);
assert.equal(supportsSizeRecommendation(letterSizes, "thobes"), true);
assert.equal(supportsSizeRecommendation(["40", "41"], "shoes"), false);
assert.equal(supportsSizeRecommendation(["S"], "accessories"), false);

console.log("Size recommendation helper tests passed");
