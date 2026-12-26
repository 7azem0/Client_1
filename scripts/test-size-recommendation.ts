import assert from "node:assert/strict";
import {
  getSizeChartEntry,
  recommendSize,
  supportsSizeRecommendation,
} from "../src/lib/size-recommendation";

const letterSizes = ["S", "M", "L", "XL", "XXL"];

assert.deepEqual(getSizeChartEntry("54")?.width, [90, 100]);
assert.equal(getSizeChartEntry("40"), undefined);
assert.equal(recommendSize({ sizes: letterSizes, height: 165, width: 95 }), "S");
assert.equal(recommendSize({ sizes: letterSizes, height: 174, width: 104 }), "M");
assert.equal(recommendSize({ sizes: letterSizes, height: 182, width: 112 }), "L");
assert.equal(recommendSize({ sizes: letterSizes, height: 190, width: 120 }), "XL");
assert.equal(recommendSize({ sizes: letterSizes, height: 198, width: 128 }), "XXL");

assert.equal(
  recommendSize({ sizes: ["54", "56", "58", "60"], height: 174, width: 104 }),
  "56",
);
assert.equal(recommendSize({ sizes: letterSizes, height: 100, width: 95 }), null);
assert.equal(recommendSize({ sizes: letterSizes, height: 174, width: 30 }), null);
assert.equal(recommendSize({ sizes: ["40", "41"], height: 174, width: 104 }), null);
assert.equal(supportsSizeRecommendation(letterSizes, "thobes"), true);
assert.equal(supportsSizeRecommendation(["40", "41"], "shoes"), false);
assert.equal(supportsSizeRecommendation(["S"], "accessories"), false);

console.log("Size recommendation helper tests passed");
