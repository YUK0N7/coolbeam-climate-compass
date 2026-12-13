import { describe, expect, it } from "vitest";

import {
  adviceIsClean,
  adviceRequestSchema,
  aiAdviceSchema,
  buildAdviceRequest,
  buildRuleBasedAdvice,
  containsForbidden,
} from "@/lib/advice";
import { CELLS } from "@/lib/cells";
import { answerQuery } from "@/lib/copilot-answers";
import { defaultTakeoff, summariseCell } from "@/lib/summary";

const summaries = CELLS.flatMap((cell) => [
  summariseCell(cell, { canopyIncrease: 0, coolRoofIncrease: 0 }, defaultTakeoff(cell)),
  summariseCell(cell, { canopyIncrease: 50, coolRoofIncrease: 100 }, {
    ...defaultTakeoff(cell),
    concreteId: "ggbs50",
    steelId: "eaf70",
  }),
]);

describe("advice safety", () => {
  it("rejects output that mentions temperature units, cost or money", () => {
    for (const bad of ["a 2°C drop", "about 3 °F", "lower temperature", "low cost", "$500", "financial return"]) {
      expect(containsForbidden(bad)).toBe(true);
    }
    expect(containsForbidden("HEI falls by 6.0 index points; 320 kg CO2e/m³")).toBe(false);
  });

  it("rule-based advice always has exactly three recommendations and stays clean", () => {
    for (const s of summaries) {
      const advice = buildRuleBasedAdvice(buildAdviceRequest(s));
      expect(advice.recommendations).toHaveLength(3);
      expect(aiAdviceSchema.safeParse(advice).success).toBe(true);
      expect(adviceIsClean(advice)).toBe(true);
      expect(advice.dataLimitations.length).toBeGreaterThan(0);
    }
  });

  it("validates the request ranges", () => {
    const ok = buildAdviceRequest(summaries[0]!);
    expect(adviceRequestSchema.safeParse(ok).success).toBe(true);
    expect(adviceRequestSchema.safeParse({ ...ok, canopyIncrease: 51 }).success).toBe(false);
    expect(adviceRequestSchema.safeParse({ ...ok, coolRoofIncrease: 101 }).success).toBe(false);
    expect(adviceRequestSchema.safeParse({ ...ok, proposedHei: 100.5 }).success).toBe(false);
    expect(adviceRequestSchema.safeParse({ ...ok, baselineCarbonKg: -1 }).success).toBe(false);
  });

  it("query answers never mention temperature or money", () => {
    const questions = ["how hot is it in celsius", "what does it cost", "best strategy", "canopy", "roof", "carbon", "hotspots", "hello"];
    for (const q of questions) {
      expect(containsForbidden(answerQuery(q, summaries[1]!, summaries))).toBe(false);
    }
  });
});
