# Brand Lab

Brand Lab is an open-source, local-only visual identity playground. Collect inspiration, try palettes and font pairings, and preview them in an interactive party lobby. Four bundled examples include original illustrated reference cards.

## Run locally

Install [Bun](https://bun.sh/), clone this repository, and run these commands from its root.

```sh
git clone <repository-url> brand-lab
cd brand-lab
bun install
bun run dev
```

Open <http://127.0.0.1:5173>. For a local production-style build, run `bun run build` followed by `bun run start` and open <http://127.0.0.1:3000>. Both servers bind to IPv4 loopback. The app is designed for a trusted local user and its editing API has no authentication. Keep it off public networks.

## User guide

Use **Moodboards** to browse and create directions, **Design Studio** to edit the selected board, and **Compare** to review two saved boards. The Studio inspector has five sections: Colors, Typography, Shapes & Effects, References, and Details. On smaller screens, open **Inspector** when you need it and collapse it to give the preview more room.

- Moodboard cards show local reference images and a font specimen. Open a reference thumbnail for a larger view and press Escape to close it. Use the arrow buttons to reorder references, then save.
- **Focus preview** hides navigation and the inspector. Press Escape or use the toolbar to exit. Fit adapts the artboard to the stage. Use 75%, 100%, or the zoom buttons for explicit magnification. Oversized artboards scroll inside the stage. Compare shares the same scaling controls. Lobby sample content is temporary.

- **New Moodboard** lets you start with just a name, copy a bundled example, or import JSON. Example copies use the original seed content.
- **Colors** commits complete HEX values immediately and expands shorthand when leaving the field. Incomplete text leaves the last valid color in the preview. Contrast checks cover the current scenario's text, panels and labels. Any suggested change is optional and undoable. Open the advanced color dialog for hue, saturation and lightness.
- **Typography** changes the preview fonts and weights. Try your own sample text without renaming the board. Latin font subsets are bundled locally. Font licenses are included in the [font notices](public/font-licenses).
- **Browse Google Fonts** searches the Fontsource Google catalog by family and category. Preview a heading and body pairing against the current pairing, then apply it as one edit. Metadata is cached locally when possible. Online previews request the selected normal weight from Google Fonts. If loading fails, check your connection or use a bundled family. Cached metadata can still be browsed offline. Browser font files may be evicted, so online families are not guaranteed to work offline.
- **Undo / Redo** controls sit next to Save in the Studio header. Use Ctrl+Z to undo and Ctrl+Y or Ctrl+Shift+Z to redo. On macOS use Cmd+Z and Cmd+Shift+Z. Focus the workspace or a toolbar button for board-level shortcuts. Text fields retain native text undo and redo. Saving preserves up to 100 edit steps in the active session. Closing or switching boards, including opening an imported board, starts a fresh history.
- **Explore color variants** adjusts hue, saturation and lightness for a selected role. Apply lighter, darker, saturation or hue variants and check contrast for actual preview text and fills.
- **Palette variations** keeps named color experiments inside one board. Switch, duplicate, annotate, compare, or reset variations to the last save. Locked roles stay unchanged in generated suggestions. Activation and edits are undoable.
- **Shapes & Effects** offers four visual presets. Pick one, customize individual settings in the dialog, or compare shapes with the same colors and typography. Modified settings show as Custom. The desktop inspector can be hidden from the toolbar, and font browsing opens in a dialog. Escape closes a dialog and returns focus to its trigger.
- **Compare** places two saved moodboards side by side on wide screens and stacks them on narrow screens. Both use the same Game Lobby, Game Selection or Results Screen scenario. Swap sides, copy colors or open a board in the editor.
- **References** accepts local PNG, JPEG and WebP images up to 5 MB or source-page links with attribution. Source links are opened on request. Brand Lab does not fetch or hotlink their images.
- **References → Manage local library** organizes originals by category, tag, and moodboard. Attach a file to several boards without copying it. Detach leaves the file intact. Deletion requires confirmation and is blocked while a saved board uses the image. Uploads must be valid single-frame images, at most 6,000 pixels per side and 20 megapixels.
- **Details → Style guide & prompts** captures aesthetic rules, examples and prompt notes. Copy a style prompt or an asset brief for manual use in another tool.
- **Moodboard actions → Moodboard JSON** exports or copies the selected board, including current unsaved editor values and the last saved metadata. **Import JSON** accepts a file or pasted document. Review the preview and confirm to create new boards with fresh IDs.
- **Moodboard actions → Export Design System** exports brand tokens from a selected draft palette variation. Choose JSON, CSS variables, or a Panda CSS starter config. The exact preview is what Copy and Download deliver. Token exports omit source images, fonts, reference metadata and style prompts.
- **Create with AI** copies a prompt that you can paste into an assistant yourself. Paste its JSON response back into Brand Lab, review the validation results and check suggested source links.

These instructions are also available from **Help**.

## JSON format and local data

The optional `paletteVariations` version 1 object contains `activeId` and an ordered `items` list. Each item has `id`, `name`, `colors`, and optional `notes`. The legacy `palette` mirrors the active item. Older documents still import and appear as one Default variation. Export includes all saved or draft variations according to the normal export workflow. Asset paths work as described below.

The [shared validator and exact example](shared/document.ts) define version 1. The envelope has `version: 1` and a `moodboard` object with name, description, tags, palette, typography, design notes and references. Exports also carry the board ID and timestamps. Legacy bare objects and arrays from the previous collection export are accepted. Missing typography defaults to Lilita One and Fredoka.

Bundled examples live in `seed/moodboards.json`. On first run the app copies examples into `.brand-lab/moodboards.json`. Existing local files remain in place. Writes use atomic replacement and are serialized within a single app process. Run one instance per data directory.

Uploaded images live in `.brand-lab/local-assets/`. The entire `.brand-lab/` directory is Git-ignored. To back up or move your workspace, stop the app and copy this directory. JSON includes root-relative asset identifiers such as `/local-assets/<id>.png`. It carries no image bytes. Copy matching files separately to resolve missing images. Deleted references leave their image files on disk.

Workshop metadata is stored in `.brand-lab/assets.json`. Copy it alongside the moodboard JSON and `local-assets/` directory for a full backup. Moodboard JSON carries style-guide fields and asset links. The app does not create a ZIP archive or include image bytes or library metadata with a moodboard export.

## Use exported design tokens

Import the CSS file in the target app and use the included classes like this.

```html
<h1 class="brand-heading">Ready to play?</h1>
<button class="brand-button">Join game</button>
```

For Panda, merge the starter's `theme.extend.tokens` into your existing config, re-run your code generation, and use `css({ bg: "brand.buttonBackground", color: "brand.buttonText", fontFamily: "brandHeading" })`. Keep application status colors in the target project's semantic tokens. JSON and Panda motion values describe timing, and the receiving app must honor reduced-motion preferences when applying animation.

Font exports include family names, weights and system fallbacks. To load an online family, add a Google Fonts CSS2 stylesheet such as `https://fonts.googleapis.com/css2?family=Roboto:wght@400&display=swap` and substitute your selected family and normal weight. For offline use, package properly licensed font files with their license notices. Copying the tokens alone does not install fonts.

## Quality checks

```sh
bun run lint
bun run format:check
bun run typecheck
bun run test
bun run build
bun run check
```

`bun run check` runs the full chain. GitHub Actions uses a frozen lockfile and runs quality checks on pull requests and pushes to main.

Released under the [MIT License](LICENSE).
