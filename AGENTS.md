<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Calculation maths stays pure and UI-free in `src/lib/engine.ts` (HEI) and `src/lib/carbon-engine.ts` (embodied carbon); pages and AI only read their outputs. Why: results must be deterministic and testable.
- Baseline cell data in `src/lib/cells.ts` is frozen; scenario and takeoff edits live in `src/hooks/use-scenario.tsx`. Why: the baseline must stay immutable.
- AI runs only through the server route `src/routes/api/climate-advice.ts` (model call in `src/lib/climate-advice.server.ts`); its output is schema-checked and discarded via `containsForbidden` in `src/lib/advice.ts`, falling back to `buildRuleBasedAdvice`. Why: keys stay server-side and unsafe output never reaches users.
- Wrap every panel in `Panel` from `src/components/panel.tsx`, which renders the mandatory disclaimer. Why: the disclaimer must appear on every panel, table and result.
- Tests for the engines and the advice safety rules live in `src/test/`; run `bunx vitest run`.
