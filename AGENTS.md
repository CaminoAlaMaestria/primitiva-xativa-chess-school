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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project structure
- Each lesson sheet (ficha) is its own single-segment route (e.g. /karpov, /peones-bajo-presion) and section pages (/campeones, /apertura-espanola, /clases-avanzadas) list them; single-segment paths keep the lesson's relative `assets/...` URLs working.
- Imported sheets are kept byte-for-byte from their source projects (src/components/karpov, src/lesson); only route wiring and the floating "Panel" back link are added.
- Section pages export their `fichas` array so a test can assert a sheet is unlocked and points at its route, without rendering the app shell.
- Offline support uses vite-plugin-pwa (generateSW, output to dist/client) registered only via src/lib/register-sw.ts, which refuses dev/preview hosts; keeps Lovable previews free of stale caches.
- Uploaded PGNs remain raw source files; exercise positions select a node by ply and SAN, including variation branches, to reproduce the supplied diagram exactly.
- StudyExerciseBoard validates the diagram's next PGN move before mounting the full study viewer; this prevents notation and analysis from revealing the answer prematurely.
- The study viewer accepts an initial node ID, defaulting to the root, so solved exercises open at their continuation without changing other lessons.
- Keyboard navigation targets the study most recently hovered or focused, so multiple study boards on a lesson do not advance together.
- Opening-study video pointers are included in the worker precache and media caching supports ranges, so complete videos download at worker installation rather than depending on partial playback.
- Every displayed SAN move goes through `figurine()` in src/lib/figurine.ts; stored and compared SAN stays plain English, so PGN matching and saved variants are unaffected.
- Mouse moves on study and section boards follow the PGN when they match it and otherwise open a temporary free-analysis line that is never saved; this keeps the supplied studies intact.
- Every control that switches the position shown on a board (diagram, exercise, game or milestone selector) calls `revealBoard()` from src/lib/reveal-board.ts; on phones the board sits below the selector, so it must scroll into view by itself.
- Beginner sheets (src/lesson-tablero, src/lesson-rey-dama) load FENs with chess.js `skipValidation` and keep cloud-safe internal keys (one letter + digits) with a `label` for the printed name; diagrams without kings or named like B1a would otherwise fail validation and the diagram_positions key policy.
- An exercise whose source gives several equivalent answers lists the extra first moves in `also` (UCI); they unlock the notation like the main line, so a correct answer from the sheet is never rejected.
