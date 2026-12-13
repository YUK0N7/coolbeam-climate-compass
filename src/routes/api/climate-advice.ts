import { createFileRoute } from "@tanstack/react-router";

import { adviceRequestSchema, buildRuleBasedAdvice, type AdviceResponse } from "@/lib/advice";
import { DISCLAIMER } from "@/lib/cells";

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "cache-control": "no-store" } });

export const Route = createFileRoute("/api/climate-advice")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return json({ error: "Request body must be valid JSON." }, 400);
        }

        const parsed = adviceRequestSchema.safeParse(raw);
        if (!parsed.success) {
          return json(
            {
              error: "Invalid request.",
              issues: parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
            },
            400,
          );
        }

        const fallback = (): AdviceResponse => buildRuleBasedAdvice(parsed.data);

        // The model key is private to the server; without it we answer from rules.
        if (!process.env["LOVABLE_API_KEY"]) return json(fallback());

        try {
          const { generateAiAdvice } = await import("@/lib/climate-advice.server");
          const advice = await generateAiAdvice(parsed.data);
          const body: AdviceResponse = { ...advice, source: "ai", disclaimer: DISCLAIMER };
          return json(body);
        } catch (error) {
          console.error("climate-advice: falling back to rule-based advice", error);
          return json(fallback());
        }
      },
    },
  },
});
