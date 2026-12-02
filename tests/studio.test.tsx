import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Editor } from "../client/Editor";
import { Actions, IconButton, ZoomCanvas } from "../client/StudioControls";
import { newBoard } from "../shared/document";

test("Studio opens with five inspector sections, a save action and named history controls", () => {
  const board = {
    ...newBoard,
    name: "Test studio",
    id: "test",
    createdAt: "",
    updatedAt: "",
  };
  const html = renderToStaticMarkup(
    <Editor
      initial={board}
      onBack={() => {}}
      onDirty={() => {}}
      onSave={async (value) => value}
      onDelete={async () => {}}
      onDuplicate={async () => {}}
      onAssets={() => {}}
    />,
  );
  for (const label of [
    "Colors",
    "Typography",
    "Shapes &amp; Effects",
    "References",
    "Details",
  ])
    expect(html).toContain(`>${label}</button>`);
  expect(html).toContain("Save changes");
  expect(html).toContain('aria-controls="studio-inspector"');
  expect(html).toContain('aria-label="Moodboard actions"');
  expect(html).toContain('aria-label="Undo (Ctrl+Z or Cmd+Z)"');
  expect(html).toContain('aria-label="Redo (Ctrl+Y or Ctrl/Cmd+Shift+Z)"');
});

test("secondary controls expose names and zoom changes only the canvas", () => {
  const html = renderToStaticMarkup(
    <>
      <Actions label="Board actions">Secondary actions</Actions>
      <IconButton label="Delete board" danger disabled>
        ×
      </IconButton>
    </>,
  );
  expect(html).toContain('aria-label="Board actions"');
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('aria-label="Delete board"');
  expect(html).toContain('title="Delete board"');
  expect(html).toContain('disabled=""');
  const zoomed = renderToStaticMarkup(
    <ZoomCanvas zoom={75}>
      <p>Preview</p>
    </ZoomCanvas>,
  );
  expect(zoomed).toContain('style="width:640px;zoom:0.75"');
  expect(zoomed).toContain("<p>Preview</p>");
});
