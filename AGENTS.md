# Brand Lab contributor guide

Brand Lab is a reusable local-only visual identity playground. Keep it local-first, database-free, and independent of cloud services. Avoid deployment configuration, unnecessary dependencies, and breaking data or API changes. Keep bundled examples separate from writable user data and prefer straightforward code.

Use Bun, Elysia, React, strict TypeScript, Vite, Panda CSS and named Lucide React icons. Use Panda tokens, recipes and reusable components. Keep the shell visually neutral and preview themes independent. Use semantic HTML, accessible controls and visible focus. Do not add Tailwind or a component framework.

Keep servers bound to 127.0.0.1. Validate JSON imports and file uploads. Never commit user uploads or overwrite user content without permission. Changes to examples belong in the seed directory.

Before editing, inspect the relevant code, tests and README. Add tests for bug fixes and important behavior. Run `bun run format` as needed and `bun run check` to verify lint, formatting, types, tests and the production build. Review the diff for unintended changes, update documentation, and summarize the changes, checks actually run, results and limitations.
