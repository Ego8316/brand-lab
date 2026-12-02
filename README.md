# Brand Lab

Brand Lab is an open-source, self-hostable visual identity playground. It keeps moodboard references, palette roles, typography notes and a live interface preview together, so a visual direction can be evaluated before it becomes a product design system.

It is a standalone creative tool—not a party game—and ships with four editable demonstration moodboards. Demo images are original SVG illustrations and are labelled as inspiration, not official collaborations.

## Screenshots

> Screenshot placeholders: gallery overview, palette editor and responsive lobby preview. Contributions of up-to-date screenshots are welcome.

## Run locally

Prerequisite: [Bun](https://bun.sh/) (current stable release). No environment variables, accounts or other services are required.

```sh
git clone <your-fork-url>
cd brand-lab
bun install
bun run dev
```

Open <http://localhost:5173>. Vite serves the client and proxies API requests to Elysia on port 3000.

## Features

- Four sample moodboards with references, notes, tags, typography and palettes
- Editable `text`, `background`, `primary`, `secondary` and `accent` roles
- Immediate responsive lobby preview, a working player control and timer
- HEX validation, copy/reset tools and WCAG text/background contrast guidance
- Create-by-duplication, editing, deletion and sample reset
- Validated local PNG, JPEG and WebP uploads (5 MB maximum)
- Portable JSON export/import for moodboard definitions
- Local JSON persistence with no database, login or cloud dependency

To make a moodboard, open the closest sample and choose **Duplicate**. Change its name, description, comma-separated tags, newline-separated notes and palette. In **Inspiration references**, upload an image, add its source URL and description, remove anything irrelevant, then save.

## Local data and images

At first API start, bundled samples from `seed/moodboards.json` are copied to `.brand-lab/moodboards.json`. All subsequent edits go to that writable local file; application source is never rewritten. Uploads go to `.brand-lab/local-assets/` with server-generated names after MIME and file-signature validation. The whole `.brand-lab/` directory is Git-ignored.

This means personal references and edits are not committed, included in a fresh clone or automatically carried into a deployment. Back up `.brand-lab/` separately if it matters. **Export JSON** includes moodboard text and image URLs, not image bytes. An imported board that points to `/local-assets/...` only displays if the matching files are separately copied into that instance's `.brand-lab/local-assets/` directory. There is no silent portable image bundle in v0.1.

## Commands

```sh
bun run dev           # client and API with file watching
bun run build         # Panda CSS code generation + production client build
bun run start         # Elysia serves the production build at http://localhost:3000
bun run lint
bun run format
bun run format:check
bun run typecheck
bun run test
bun run check         # all checks and production build
```

Tests cover color validation/contrast and file-backed moodboard persistence. GitHub Actions runs the same lint, formatting, type, test and build checks with a frozen lockfile on pushes to `main` and pull requests. Dependabot checks npm and Actions dependencies weekly.

## Production and security

Run `bun run build`, then `bun run start`. Set `PORT` only if the default `3000` is unsuitable. Put a conventional TLS reverse proxy in front if serving on a network, and persist `.brand-lab/` on a writable volume.

**The editing and upload APIs have no authentication. Do not expose this application to the public internet as-is.** Keep it on a trusted local network, or add authentication and request protections at the reverse proxy/application layer. Uploaded assets are local content and must be reviewed by the operator.

## Architecture

- `client/`: React views and reusable playground UI
- `server/`: Elysia API, upload boundary and JSON repository
- `shared/`: strict TypeScript data types and palette utilities
- `seed/`: read-only bundled moodboards
- `public/demo/`: redistributable original SVG placeholders
- `tests/`: Bun tests

Panda CSS handles the application styling and generated utilities; there is no Tailwind or UI framework. Asset storage is accessed only through the API boundary, leaving room for a future storage adapter.

## Known limitations and next steps

v0.1 has no accounts, collaboration, image bundling, cloud storage, arbitrary canvas or AI generation. Import replaces the current moodboard list, asset deletion is manual, and conflict handling assumes one local editor. Likely enhancements are authenticated multi-user hosting, zip export with validated assets, more preview templates, custom font uploads, reorderable references and a storage adapter interface.

Released under the [MIT License](LICENSE).
