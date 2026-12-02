# Brand Lab contributor guide

Brand Lab is a reusable local-only visual identity playground. Keep it local-first, database-free, and independent of cloud services. Avoid deployment configuration, unnecessary dependencies, and breaking data or API changes. Keep bundled examples separate from writable user data and prefer straightforward code.

Use Bun, Elysia, React, strict TypeScript, Vite, Panda CSS and named Lucide React icons. Use Panda tokens, recipes and reusable components. Keep the shell visually neutral and preview themes independent. Use semantic HTML, accessible controls and visible focus. Do not add Tailwind or a component framework.

Keep servers bound to 127.0.0.1. Validate JSON imports and file uploads. Never commit user uploads or overwrite user content without permission. Changes to examples belong in the seed directory.

Editor history holds up to 100 snapshots per mounted moodboard. Group related input events, clear redo on a divergent edit, and preserve history across saves. Opening another board or an imported board starts a fresh history. Scope shortcuts to the editor workspace and leave native undo and redo to text inputs and contenteditable fields.

Keep preview variables on each preview root. The editor and read-only Compare view share the same scenario registry. Compare uses saved boards and one scenario for both sides. Put HEX/HSL conversion and variant logic in the shared color utilities and test changes there.

The shared font catalog validates Fontsource metadata and gates Google Fonts CSS URLs by family and weight. Keep metadata discovery optional, cache it locally, deduplicate stylesheet loads, and preserve bundled font fallbacks. Online font requests are only for discovery and preview rendering. Persisted imports can retain syntactically valid font names offline.

Before editing, inspect the relevant code, tests and README. Add tests for bug fixes and important behavior. Run `bun run format` as needed and `bun run check` to verify lint, formatting, types, tests and the production build. Review the diff for unintended changes, update documentation, and summarize the changes, checks actually run, results and limitations.

Keep preview focus, zoom, and sample copy in UI state. Route reference reordering through editor history. Only use validated local asset paths for gallery and lightbox images.

Palette variation helpers own active ID and derive the compatibility palette. Keep variant activation, edits, and reset in the normal moodboard history. A single legacy palette appears as a Default variation without rewriting files at load.

Visual-language values are bounded enums and integers. Derive safe scoped CSS variables in the shared visual-language module and honor reduced motion in preview styles. Use the same renderer for preset comparison and normal scenarios.

Keep originals in the existing local-assets directory and metadata in ignored assets.json. Reference stable IDs without duplicating files. Decode uploads locally with bounded Sharp settings and guard deletion against saved references under the store transaction. Style prompts and asset briefs are plain text for manual use.

Generate design-token artifacts from the selected draft variation using shared validation. Keep preview, copy, and downloads on the same serialized output. Brand token exports exclude images and font files and never modify a destination repository.

The primary navigation is Moodboards, Design Studio, and Compare. Keep advanced library operations reachable from References, and place board exports in the actions menu. Share toolbar, icon-button and zoom controls between Studio and Compare. Keep type specimens in the wide canvas and verify layout at desktop, tablet and mobile widths for substantial UI changes.

Drive Studio and Compare zoom from the shared canvas scale model. Focus mode and inspector layout are temporary view state. Keep preset matching based on validated values and contrast checks tied to actual rendered text surfaces. Editable colors must retain the last valid value while HEX draft text is incomplete.
